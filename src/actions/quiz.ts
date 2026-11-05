"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { adminEmail, sendEmail } from "@/lib/email";
import { computeLeadScore } from "@/lib/leadScoring";
import { leadSchema } from "@/lib/validations/lead";
import { BOT_CHECK_ERROR, passesBotCheck } from "@/lib/botCheck";
import { clientIp, hashIp } from "@/lib/rateLimit";
import { PRIVACY_VERSION } from "@/content/legal/config";
import { trafficSourceFromForm } from "@/lib/leadSource";
import { siteUrl } from "@/lib/leadEmails";
import { parseQuizAnswers, quizAnswersToQuery } from "@/lib/quiz/scoring";
import { getQuizResult } from "@/lib/quiz/quizQueries";
import { toQuizRecord } from "@/lib/quiz/record";
import { adminNewQuizLeadEmail, buyerQuizResultEmail } from "@/lib/quiz/quizEmails";

export type QuizLeadResult = { success: true } | { success: false; error: string };

const RATE_LIMIT_PER_HOUR = 5;
const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;
const QUIZ_CONSENT_ERROR = "יש לאשר שמלאו לך 18 ושצוות Ownit יכול לחזור אליך";

const quizContactSchema = leadSchema.pick({ fullName: true, phone: true, email: true, newsletterOptIn: true }).extend({
  contactConsent: z.boolean().refine((v) => v, QUIZ_CONSENT_ERROR),
});

/**
 * Contact form on the quiz result screen. Creates a lead with no listing for the admin,
 * scored on the answers again here, and emails the buyer their result.
 */
export async function submitQuizLead(formData: FormData): Promise<QuizLeadResult> {
  // Honeypot: real users never see this field. Pretend it worked and save nothing.
  if (String(formData.get("website") ?? "").trim() !== "") return { success: true };

  const answers = parseQuizAnswers((key) => formData.get(key) as string | null);
  if (!answers) return { success: false, error: "התשובות למבחן חסרות. אפשר להתחיל אותו מחדש." };

  const parsed = quizContactSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    newsletterOptIn: formData.get("newsletterOptIn") === "on",
    contactConsent: formData.get("contactConsent") === "on",
  });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  const data = parsed.data;

  const h = await headers();
  const ip = clientIp(h);
  if (!(await passesBotCheck(formData, ip))) return { success: false, error: BOT_CHECK_ERROR };
  const ipHash = hashIp(ip);
  const recentSubmissions = await prisma.leadActivity.count({
    where: { ipHash, type: { in: ["CREATED", "RESUBMITTED"] }, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recentSubmissions >= RATE_LIMIT_PER_HOUR) {
    return { success: false, error: "נשלחו יותר מדי פניות בזמן קצר. אפשר לנסות שוב בעוד שעה." };
  }

  const record = toQuizRecord(answers, await getQuizResult(answers));
  const { score, isBroker } = computeLeadScore({ listingPrice: null, budgetRange: answers.budget, timeframe: answers.timeframe });
  const session = await auth();
  const fields = {
    fullName: data.fullName,
    email: data.email,
    budgetRange: answers.budget,
    timeframe: answers.timeframe,
    quizResult: record,
    score,
    isBroker,
    privacyVersion: PRIVACY_VERSION,
    userAgent: h.get("user-agent")?.slice(0, 500) ?? null,
    referrer: h.get("referer")?.slice(0, 500) ?? null,
  };

  // Same phone retaking the quiz within 24h: update that lead instead of adding another
  const duplicate = await prisma.lead.findFirst({
    where: { listingId: null, quizResult: { not: Prisma.DbNull }, phone: data.phone, createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) } },
    orderBy: { createdAt: "desc" },
  });
  const lead = duplicate
    ? await prisma.lead.update({
        where: { id: duplicate.id },
        data: {
          ...fields,
          newsletterOptIn: duplicate.newsletterOptIn || data.newsletterOptIn,
          userId: session?.user?.id ?? duplicate.userId,
          activities: { create: { type: "RESUBMITTED", ipHash } },
        },
      })
    : await prisma.lead.create({
        data: {
          ...fields,
          ...trafficSourceFromForm(formData),
          phone: data.phone,
          newsletterOptIn: data.newsletterOptIn,
          userId: session?.user?.id ?? null,
          activities: { create: { type: "CREATED", toStatus: "NEW", ipHash } },
        },
      });

  // Emails go out after the response, so the buyer isn't kept waiting on them
  after(async () => {
    const admin = adminEmail();
    if (admin && !duplicate) {
      const { subject, html } = adminNewQuizLeadEmail(lead, record);
      await sendEmail(admin, subject, html, { replyTo: lead.email });
    }
    const toBuyer = buyerQuizResultEmail(lead.fullName, record, `${siteUrl()}/quiz/result?${quizAnswersToQuery(answers)}`);
    await sendEmail(lead.email, toBuyer.subject, toBuyer.html, admin ? { replyTo: admin } : {});
  });

  return { success: true };
}
