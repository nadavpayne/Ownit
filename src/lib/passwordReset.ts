import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendEmail } from "@/lib/email";
import { button, layout, siteUrl } from "@/lib/leadEmails";

// "Forgot password": a one-time link emailed to the account's address. The
// token is only stored hashed, works once, and expires after an hour. Opening
// the link only shows the form; the password changes when it's submitted, so
// mail scanners that open links can't use it up.

const TOKEN_TTL_MS = 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Replaces any earlier reset link for this user with a new one and emails it. */
export async function sendPasswordResetEmail(user: { id: string; email: string; fullName: string }): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
    }),
  ]);

  const link = `${siteUrl()}/reset-password?token=${token}`;
  if (process.env.NODE_ENV === "development") console.info(`[password-reset] link for ${user.email}: ${link}`);

  const html = layout(
    "איפוס סיסמה",
    `<p style="margin:0 0 8px">שלום ${escapeHtml(user.fullName)},</p>
    <p style="margin:0">קיבלנו בקשה לאפס את הסיסמה לחשבון שלך ב-Ownit. לחצו על הכפתור כדי לבחור סיסמה חדשה.</p>
    ${button(link, "בחירת סיסמה חדשה")}
    <p style="margin:24px 0 0;font-size:13px;color:#64748b">הקישור בתוקף לשעה אחת ואפשר להשתמש בו פעם אחת. אם לא ביקשת לאפס סיסמה, אפשר להתעלם מהמייל הזה — הסיסמה שלך לא תשתנה.</p>`
  );
  const result = await sendEmail(user.email, "איפוס הסיסמה ל-Ownit", html);
  return result.sent;
}

export type ResetResult = "reset" | "invalid" | "expired";

/** Sets the new password if the link is valid. Also confirms the account's email, since the link proves the owner reads it. */
export async function resetPasswordWithToken(token: string, password: string): Promise<ResetResult> {
  if (!token) return "invalid";
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row) return "invalid";
  if (row.expiresAt < new Date()) {
    await prisma.passwordResetToken.delete({ where: { id: row.id } }).catch(() => {});
    return "expired";
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.findUnique({ where: { id: row.userId }, select: { emailVerifiedAt: true } });
  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { passwordHash, ...(user?.emailVerifiedAt ? {} : { emailVerifiedAt: new Date() }) },
    }),
    prisma.passwordResetToken.deleteMany({ where: { userId: row.userId } }),
    prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
  ]);
  return "reset";
}
