import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { escapeHtml, isEmailConfigured, sendEmail } from "@/lib/email";
import { button, layout, siteUrl } from "@/lib/leadEmails";

// Double opt-in: a new account can't sign in until its owner clicks the link
// emailed to them. Only enforced once real sending is set up (Resend key plus an
// EMAIL_FROM on a verified domain); until then nobody could receive the link, so
// accounts work straight away, as before.

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export function isEmailVerificationRequired(): boolean {
  return isEmailConfigured() && Boolean(process.env.EMAIL_FROM);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Replaces any earlier link for this user with a new one and emails it. */
export async function sendVerificationEmail(user: { id: string; email: string; fullName: string }): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } }),
    prisma.emailVerificationToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
    }),
  ]);

  const link = `${siteUrl()}/verify-email?token=${token}`;
  if (process.env.NODE_ENV === "development") console.info(`[email-verification] link for ${user.email}: ${link}`);

  const html = layout(
    "אישור כתובת האימייל",
    `<p style="margin:0 0 8px">שלום ${escapeHtml(user.fullName)},</p>
    <p style="margin:0">כדי להשלים את ההרשמה ל-Ownit, יש לאשר שכתובת האימייל הזו שלך.</p>
    ${button(link, "אישור החשבון")}
    <p style="margin:24px 0 0;font-size:13px;color:#64748b">הקישור בתוקף ל-24 שעות. אם לא נרשמת ל-Ownit, אפשר להתעלם מהמייל הזה — החשבון לא יופעל.</p>`
  );
  const result = await sendEmail(user.email, "אישור ההרשמה ל-Ownit", html);
  return result.sent;
}

export type ConfirmResult = "confirmed" | "invalid" | "expired";

/** Marks the account confirmed. A link works once; an expired one can be re-sent from the login page. */
export async function confirmEmailToken(token: string): Promise<ConfirmResult> {
  if (!token) return "invalid";
  const row = await prisma.emailVerificationToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row) return "invalid";
  if (row.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: row.id } }).catch(() => {});
    return "expired";
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
  ]);
  return "confirmed";
}
