"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { registerSchema, resetPasswordSchema } from "@/lib/validations/auth";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/content/legal/config";
import { linkedProviders } from "@/lib/socialAuth";
import { trafficSourceFromForm } from "@/lib/leadSource";
import { BOT_CHECK_ERROR, passesBotCheck } from "@/lib/botCheck";
import { clientIp, hashIp, HOUR, isRateLimited } from "@/lib/rateLimit";
import {
  confirmEmailCode,
  confirmEmailToken,
  isEmailVerificationRequired,
  sendVerificationEmail,
  type ConfirmResult,
} from "@/lib/emailVerification";
import { resetPasswordWithToken, sendPasswordResetEmail, type ResetResult } from "@/lib/passwordReset";

export type RegisterResult =
  | { success: true; needsVerification: boolean }
  | { success: false; error: string };

const VERIFICATION_RESENDS_PER_HOUR = 3;
// 5 digits = 100,000 codes, so a handful of guesses an hour gets nowhere
const CODE_ATTEMPTS_PER_HOUR_PER_ACCOUNT = 8;
const CODE_ATTEMPTS_PER_HOUR_PER_IP = 30;
const RESET_REQUESTS_PER_HOUR_PER_IP = 5;
const RESET_REQUESTS_PER_HOUR_PER_EMAIL = 3;
const RESET_ATTEMPTS_PER_HOUR = 10;

export async function registerUser(
  formData: FormData
): Promise<RegisterResult> {
  // Honeypot: real users never see this field. Pretend it worked and save nothing.
  if (String(formData.get("website") ?? "").trim() !== "") return { success: true, needsVerification: true };

  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    role: formData.get("role"),
    acceptTerms: formData.get("acceptTerms") === "on",
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }

  const ip = clientIp(await headers());
  if (!(await passesBotCheck(formData, ip))) return { success: false, error: BOT_CHECK_ERROR };

  const { fullName, email, phone, password, role } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false, error: "כתובת האימייל כבר רשומה במערכת" };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const needsVerification = isEmailVerificationRequired();

  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      phone,
      passwordHash,
      role,
      emailVerifiedAt: needsVerification ? null : new Date(),
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      ...trafficSourceFromForm(formData),
    },
  });

  if (needsVerification) await sendVerificationEmail(user);

  return { success: true, needsVerification };
}

/**
 * "Send me a new code". Always reports success, so it can't be used to find out
 * which addresses have accounts.
 */
export async function resendVerificationEmail(rawEmail: string): Promise<{ success: true }> {
  const email = String(rawEmail ?? "").trim().slice(0, 200);
  const ipHash = hashIp(clientIp(await headers()));
  if (!email || (await isRateLimited(`verify-resend:${ipHash}`, VERIFICATION_RESENDS_PER_HOUR, HOUR))) {
    return { success: true };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerifiedAt) await sendVerificationEmail(user);
  return { success: true };
}

export type VerifyCodeResult = { success: true } | { success: false; error: string };

/** The 5-digit code from the sign-up email, typed on the site (sign-up and login forms). */
export async function verifyEmailCode(rawEmail: string, rawCode: string): Promise<VerifyCodeResult> {
  const email = String(rawEmail ?? "").trim().slice(0, 200);
  const code = String(rawCode ?? "").replace(/\D/g, "");
  if (!email || code.length !== 5) return { success: false, error: "יש להקליד את 5 הספרות מהמייל" };

  const ipHash = hashIp(clientIp(await headers()));
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true } });
  const tooMany =
    (await isRateLimited(`verify-code:${ipHash}`, CODE_ATTEMPTS_PER_HOUR_PER_IP, HOUR)) ||
    (user && (await isRateLimited(`verify-code-user:${user.id}`, CODE_ATTEMPTS_PER_HOUR_PER_ACCOUNT, HOUR)));
  if (tooMany) return { success: false, error: "יותר מדי ניסיונות. אפשר לנסות שוב בעוד שעה." };

  const wrong = { success: false as const, error: "הקוד שגוי. בדקו את המייל ונסו שוב." };
  if (!user) return wrong;
  if (user.emailVerifiedAt) return { success: true };

  const result = await confirmEmailCode(user.id, code);
  if (result === "confirmed") return { success: true };
  if (result === "expired") return { success: false, error: "פג תוקף הקוד. אפשר לבקש קוד חדש." };
  return wrong;
}

/** Links from emails sent before the switch to codes (/verify-email). */
export async function confirmEmail(token: string): Promise<ConfirmResult> {
  return confirmEmailToken(String(token ?? ""));
}

/**
 * "Forgot password". Always reports success, so the form can't be used to find
 * out which addresses have accounts; the email only goes out if one exists.
 */
export async function requestPasswordReset(rawEmail: string): Promise<{ success: true }> {
  const email = String(rawEmail ?? "").trim().toLowerCase().slice(0, 200);
  const ipHash = hashIp(clientIp(await headers()));
  if (
    !email ||
    (await isRateLimited(`reset-request:${ipHash}`, RESET_REQUESTS_PER_HOUR_PER_IP, HOUR)) ||
    // Hashed like IPs, so the counter table holds no email addresses
    (await isRateLimited(`reset-request-email:${hashIp(email)}`, RESET_REQUESTS_PER_HOUR_PER_EMAIL, HOUR))
  ) {
    return { success: true };
  }

  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (user) await sendPasswordResetEmail(user, user.passwordHash ? [] : await linkedProviders(user.id));
  return { success: true };
}

export type ResetPasswordResult = { success: true } | { success: false; error: string; reason?: Exclude<ResetResult, "reset"> };

/** The form on /reset-password (the link from the email). */
export async function resetPassword(token: string, password: string): Promise<ResetPasswordResult> {
  const parsed = resetPasswordSchema.safeParse({ token, password });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };

  const ipHash = hashIp(clientIp(await headers()));
  if (await isRateLimited(`reset-attempt:${ipHash}`, RESET_ATTEMPTS_PER_HOUR, HOUR)) {
    return { success: false, error: "יותר מדי ניסיונות. אפשר לנסות שוב בעוד שעה." };
  }

  const result = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  if (result === "reset") return { success: true };
  return {
    success: false,
    reason: result,
    error: result === "expired" ? "פג תוקף הקישור. אפשר לבקש קישור חדש." : "הקישור לא תקין או שכבר השתמשו בו. אפשר לבקש קישור חדש.",
  };
}
