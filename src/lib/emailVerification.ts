import { createHash, randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { escapeHtml, isEmailConfigured, sendEmail } from "@/lib/email";
import { layout } from "@/lib/leadEmails";

// Double opt-in: a new account can't sign in until its owner types the 5-digit
// code emailed to them into the site. Only enforced once real sending is set up
// (Resend key plus an EMAIL_FROM on a verified domain); until then nobody could
// receive the code, so accounts work straight away, as before.

const CODE_TTL_MS = 30 * 60 * 1000;
const LINK_TTL_MS = 24 * 60 * 60 * 1000;

export function isEmailVerificationRequired(): boolean {
  // Off for now while sellers are onboarded by phone: new accounts are created already verified.
  // To turn it back on, set REQUIRE_EMAIL_VERIFICATION="true".
  if (process.env.REQUIRE_EMAIL_VERIFICATION !== "true") return false;
  return isEmailConfigured() && Boolean(process.env.EMAIL_FROM);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Salted with the user id: a 5-digit code alone repeats across users, and the
// column is unique
function hashCode(userId: string, code: string): string {
  return hashToken(`code:${userId}:${code}`);
}

/** Replaces any earlier code for this user with a new one and emails it. */
export async function sendVerificationEmail(user: { id: string; email: string; fullName: string }): Promise<boolean> {
  const code = String(randomInt(0, 100_000)).padStart(5, "0");
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
    prisma.emailVerificationToken.create({
      data: { userId: user.id, tokenHash: hashCode(user.id, code), expiresAt: new Date(Date.now() + CODE_TTL_MS) },
    }),
  ]);

  if (process.env.NODE_ENV === "development") console.info(`[email-verification] code for ${user.email}: ${code}`);

  const html = layout(
    "קוד האימות שלך",
    `<p style="margin:0 0 8px">שלום ${escapeHtml(user.fullName)},</p>
    <p style="margin:0">כדי להשלים את ההרשמה ל-Ownit, הקלידו את הקוד הזה באתר:</p>
    <p dir="ltr" style="margin:20px 0 0;text-align:center;font-size:34px;font-weight:bold;letter-spacing:10px;color:#0f172a">${code}</p>
    <p style="margin:24px 0 0;font-size:13px;color:#64748b">הקוד בתוקף ל-30 דקות. אם לא נרשמת ל-Ownit, אפשר להתעלם מהמייל הזה — החשבון לא יופעל.</p>`
  );
  const result = await sendEmail(user.email, `${code} — קוד האימות שלך ב-Ownit`, html);
  return result.sent;
}

export type ConfirmResult = "confirmed" | "invalid" | "expired";

async function markConfirmed(userId: string) {
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.deleteMany({ where: { userId } }),
  ]);
}

/** Checks the code typed on the site. Callers rate-limit attempts. */
export async function confirmEmailCode(userId: string, code: string): Promise<ConfirmResult> {
  if (!/^\d{5}$/.test(code)) return "invalid";
  const row = await prisma.emailVerificationToken.findUnique({ where: { tokenHash: hashCode(userId, code) } });
  if (!row || row.userId !== userId) return "invalid";
  if (row.expiresAt < new Date()) return "expired";
  await markConfirmed(userId);
  return "confirmed";
}

/**
 * Links from emails sent before the switch to codes (/verify-email). Only their
 * original 24 hours are left, so this can go once those have passed.
 */
export async function confirmEmailToken(token: string): Promise<ConfirmResult> {
  if (!token) return "invalid";
  const row = await prisma.emailVerificationToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row) return "invalid";
  if (row.expiresAt < new Date() || row.createdAt.getTime() + LINK_TTL_MS < Date.now()) {
    await prisma.emailVerificationToken.delete({ where: { id: row.id } }).catch(() => {});
    return "expired";
  }
  await markConfirmed(row.userId);
  return "confirmed";
}
