"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations/auth";
import { BOT_CHECK_ERROR, passesBotCheck } from "@/lib/botCheck";
import { clientIp, hashIp, HOUR, isRateLimited } from "@/lib/rateLimit";
import { confirmEmailToken, isEmailVerificationRequired, sendVerificationEmail, type ConfirmResult } from "@/lib/emailVerification";

export type RegisterResult =
  | { success: true; needsVerification: boolean }
  | { success: false; error: string };

const REGISTRATIONS_PER_HOUR = 5;
const VERIFICATION_RESENDS_PER_HOUR = 3;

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
    adultConfirmed: formData.get("adultConfirmed") === "on",
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }

  const ip = clientIp(await headers());
  if (!(await passesBotCheck(formData, ip))) return { success: false, error: BOT_CHECK_ERROR };
  if (await isRateLimited(`register:${hashIp(ip)}`, REGISTRATIONS_PER_HOUR, HOUR)) {
    return { success: false, error: "נוצרו יותר מדי חשבונות בזמן קצר. אפשר לנסות שוב בעוד שעה." };
  }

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
      adultConfirmedAt: new Date(),
      emailVerifiedAt: needsVerification ? null : new Date(),
    },
  });

  if (needsVerification) await sendVerificationEmail(user);

  return { success: true, needsVerification };
}

/**
 * "Send the confirmation link again" on the login page. Always reports success,
 * so the form can't be used to find out which addresses have accounts.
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

/** The "confirm my account" button on /verify-email (a click, not the GET, so mail scanners can't confirm). */
export async function confirmEmail(token: string): Promise<ConfirmResult> {
  return confirmEmailToken(String(token ?? ""));
}
