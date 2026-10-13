"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { escapeHtml, sendEmail } from "@/lib/email";
import { isValidEmail } from "@/lib/validations/business";

export type FaqQuestionResult = { success: true } | { success: false; error: string };

const questionSchema = z.object({
  fullName: z.string().trim().min(2, "יש להזין שם").max(100, "השם ארוך מדי"),
  email: z.string().trim().max(200, "כתובת אימייל לא תקינה").refine(isValidEmail, "כתובת אימייל לא תקינה"),
  question: z.string().trim().min(5, "יש לכתוב את השאלה").max(2000, "השאלה ארוכה מדי"),
});

// Per-server-instance limit; enough to stop a single script from flooding the inbox.
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const recentByIp = new Map<string, number[]>();

function overLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (recentByIp.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    recentByIp.set(ip, recent);
    return true;
  }
  recentByIp.set(ip, [...recent, now]);
  return false;
}

/** "Ask us" form at the bottom of the FAQ page. Goes to FAQ_QUESTIONS_EMAIL; replies go to the asker. */
export async function sendFaqQuestion(formData: FormData): Promise<FaqQuestionResult> {
  // Honeypot: real users never see this field. Pretend it worked and send nothing.
  if (String(formData.get("website") ?? "").trim() !== "") return { success: true };

  const parsed = questionSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    question: String(formData.get("question") ?? ""),
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }
  const { fullName, email, question } = parsed.data;

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (overLimit(ip)) {
    return { success: false, error: "נשלחו יותר מדי שאלות בזמן קצר. אפשר לנסות שוב בעוד שעה." };
  }

  const to = process.env.FAQ_QUESTIONS_EMAIL;
  if (!to) {
    console.warn("[faq] FAQ_QUESTIONS_EMAIL not set — question from the FAQ page was not sent");
    return { success: true };
  }

  const html = `<!doctype html>
<html lang="he" dir="rtl">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;direction:rtl;text-align:right">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px">
      <h1 style="margin:0 0 16px;font-size:20px">שאלה חדשה מעמוד השאלות והתשובות</h1>
      <p style="margin:0 0 4px"><strong>${escapeHtml(fullName)}</strong> · <span dir="ltr">${escapeHtml(email)}</span></p>
      <p style="margin:16px 0 0;padding:12px;background:#f1f5f9;border-radius:8px;white-space:pre-line">${escapeHtml(question)}</p>
      <p style="margin:16px 0 0;font-size:13px;color:#64748b">אפשר להשיב ישירות למייל הזה — התשובה תגיע לשואל.</p>
    </div>
  </body>
</html>`;

  const result = await sendEmail(to, `שאלה חדשה מ-${fullName} — Ownit`, html, { replyTo: email });
  if (!result.sent && result.reason === "failed") {
    return { success: false, error: "השליחה נכשלה. אפשר לנסות שוב בעוד כמה דקות." };
  }
  return { success: true };
}
