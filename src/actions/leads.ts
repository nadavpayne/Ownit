"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminEmail, sendEmail } from "@/lib/email";
import { adminNewLeadEmail, buyerConfirmationEmail } from "@/lib/leadEmails";
import { computeLeadScore } from "@/lib/leadScoring";
import { leadSchema } from "@/lib/validations/lead";
import { BOT_CHECK_ERROR, passesBotCheck } from "@/lib/botCheck";
import { clientIp, hashIp } from "@/lib/rateLimit";
import { PRIVACY_VERSION } from "@/content/legal/config";

export type CreateLeadResult = { success: true } | { success: false; error: string };

const RATE_LIMIT_PER_HOUR = 5;
const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Traffic source the form read from sessionStorage (captured on the visitor's
 * landing page). trafficReferrer is "" for a captured direct visit and null when
 * the browser sent nothing (e.g. storage blocked).
 */
function trafficSource(formData: FormData) {
  const clip = (key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max) || null;
  return {
    trafficReferrer: formData.get("src_captured") === "1" ? String(formData.get("src_ref") ?? "").trim().slice(0, 500) : null,
    utmSource: clip("utm_source", 100),
    utmMedium: clip("utm_medium", 100),
    utmCampaign: clip("utm_campaign", 150),
  };
}

/**
 * Public inquiry form on a listing page. The lead goes to the admin only —
 * nothing here contacts the seller.
 */
export async function createLead(listingId: string, formData: FormData): Promise<CreateLeadResult> {
  // Honeypot: real users never see this field. Pretend it worked and save nothing.
  if (String(formData.get("website") ?? "").trim() !== "") return { success: true };

  const parsed = leadSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    budgetRange: String(formData.get("budgetRange") ?? ""),
    timeframe: String(formData.get("timeframe") ?? ""),
    financing: String(formData.get("financing") ?? ""),
    inquirerType: String(formData.get("inquirerType") ?? ""),
    message: String(formData.get("message") ?? ""),
    newsletterOptIn: formData.get("newsletterOptIn") === "on",
    shareConsent: formData.get("shareConsent") === "on",
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }
  const data = parsed.data;

  const listing = await prisma.business.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      listingNumber: true,
      title: true,
      price: true,
      status: true,
      category: { select: { slug: true } },
      city: { select: { name: true } },
    },
  });
  if (!listing || listing.status !== "PUBLISHED") {
    return { success: false, error: "העסק הזה לא זמין כרגע לפניות" };
  }

  const h = await headers();
  const ip = clientIp(h);
  if (!(await passesBotCheck(formData, ip))) return { success: false, error: BOT_CHECK_ERROR };
  const ipHash = hashIp(ip);
  const recentSubmissions = await prisma.leadActivity.count({
    where: {
      ipHash,
      type: { in: ["CREATED", "RESUBMITTED"] },
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recentSubmissions >= RATE_LIMIT_PER_HOUR) {
    return { success: false, error: "נשלחו יותר מדי פניות בזמן קצר. אפשר לנסות שוב בעוד שעה." };
  }

  const session = await auth();
  const source = {
    userAgent: h.get("user-agent")?.slice(0, 500) ?? null,
    referrer: h.get("referer")?.slice(0, 500) ?? null,
  };
  const traffic = trafficSource(formData);
  const consent = { shareConsent: true, shareConsentAt: new Date(), privacyVersion: PRIVACY_VERSION };

  // Same phone on the same listing within 24h: update that lead instead of
  // creating a duplicate. New answers win, but a field left empty this time
  // keeps what the buyer said before. Status and admin notes stay as they are.
  const duplicate = await prisma.lead.findFirst({
    where: { listingId, phone: data.phone, createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) } },
    orderBy: { createdAt: "desc" },
  });

  if (duplicate) {
    const merged = {
      budgetRange: data.budgetRange ?? duplicate.budgetRange,
      timeframe: data.timeframe ?? duplicate.timeframe,
      financing: data.financing ?? duplicate.financing,
      inquirerType: data.inquirerType ?? duplicate.inquirerType,
      message: data.message ?? duplicate.message,
    };
    const { score, isBroker } = computeLeadScore({ listingPrice: listing.price == null ? null : Number(listing.price), ...merged });
    await prisma.lead.update({
      where: { id: duplicate.id },
      data: {
        ...merged,
        ...source,
        ...consent,
        // Keep the first visit's traffic source if it was already captured
        ...(duplicate.trafficReferrer === null && !duplicate.utmSource ? traffic : {}),
        fullName: data.fullName,
        email: data.email,
        // An unticked box isn't an opt-out: keep an earlier explicit opt-in
        newsletterOptIn: duplicate.newsletterOptIn || data.newsletterOptIn,
        score,
        isBroker,
        userId: session?.user?.id ?? duplicate.userId,
        activities: { create: { type: "RESUBMITTED", ipHash } },
      },
    });
    return { success: true };
  }

  const { score, isBroker } = computeLeadScore({ listingPrice: listing.price == null ? null : Number(listing.price), ...data });
  const lead = await prisma.lead.create({
    data: {
      ...source,
      ...traffic,
      ...consent,
      listingId,
      fullName: data.fullName,
      phone: data.phone,
      email: data.email,
      budgetRange: data.budgetRange ?? null,
      timeframe: data.timeframe ?? null,
      financing: data.financing ?? null,
      inquirerType: data.inquirerType ?? null,
      message: data.message ?? null,
      newsletterOptIn: data.newsletterOptIn,
      score,
      isBroker,
      userId: session?.user?.id ?? null,
      activities: { create: { type: "CREATED", toStatus: "NEW", ipHash } },
    },
  });

  // Emails go out after the response, so the buyer isn't kept waiting on them
  after(async () => {
    const admin = adminEmail();
    if (admin) {
      const { subject, html } = adminNewLeadEmail(lead, listing);
      await sendEmail(admin, subject, html, { replyTo: lead.email });
    } else {
      console.warn("[leads] ADMIN_EMAIL not set — no admin notification for new lead", lead.id);
    }
    const confirmation = buyerConfirmationEmail(lead.fullName, listing);
    await sendEmail(lead.email, confirmation.subject, confirmation.html, admin ? { replyTo: admin } : {});
  });

  return { success: true };
}
