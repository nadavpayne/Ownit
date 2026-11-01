"use server";

import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { needsSignupCompletion } from "@/lib/socialAuth";
import { trafficSourceFromForm } from "@/lib/leadSource";
import { isValidIsraeliPhone, normalizeIsraeliPhone } from "@/lib/validations/business";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/content/legal/config";

// The screen (/complete-signup) that a Google / Apple sign-up passes through
// before using the site: 18+, terms and privacy (required, saved with their
// versions like the email sign-up), the newsletter separately, and a mobile
// number, which Google / Apple don't provide. An account that already accepted
// the terms but has no phone (signed up before it was asked) only adds the phone.

const SIGNUP_PHONE_ERROR = "יש להזין מספר נייד תקין (05X ו-10 ספרות)";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "יש להזין שם מלא").max(100, "השם ארוך מדי"),
  role: z.enum(["BUYER", "SELLER"]),
  phone: z.string().trim().max(20, SIGNUP_PHONE_ERROR).refine(isValidIsraeliPhone, SIGNUP_PHONE_ERROR).transform(normalizeIsraeliPhone),
  acceptTerms: z.literal(true, { error: "ההרשמה מגיל 18 בלבד. יש לאשר את ההצהרה, את התקנון ואת מדיניות הפרטיות" }),
  marketingOptIn: z.boolean(),
});

export type CompleteSignupResult = { success: true } | { success: false; error: string };

export async function completeSocialSignup(formData: FormData): Promise<CompleteSignupResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר מחדש" };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, role: true, passwordHash: true, termsAcceptedAt: true, phone: true },
  });
  if (!user) return { success: false, error: "החשבון לא נמצא" };
  if (!needsSignupCompletion(user)) return { success: true };

  const needsTerms = !user.termsAcceptedAt;
  const needsPhone = !user.phone;
  // A brand-new social account also picks its name and buyer/seller here. An
  // existing account that just linked Google / Apple keeps both.
  const isNew = !user.passwordHash && user.role !== "ADMIN";
  // Fields this account doesn't fill in get placeholder values that pass
  const parsed = signupSchema.safeParse({
    fullName: needsTerms && isNew ? formData.get("fullName") : user.fullName || "—",
    role: needsTerms && isNew ? formData.get("role") : "BUYER",
    phone: needsPhone ? String(formData.get("phone") ?? "") : "0500000000",
    acceptTerms: needsTerms ? formData.get("acceptTerms") === "on" : true,
    marketingOptIn: formData.get("marketingOptIn") === "on",
  });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };

  const now = new Date();
  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(needsPhone ? { phone: parsed.data.phone } : {}),
      ...(needsTerms
        ? {
            ...(isNew ? { fullName: parsed.data.fullName, role: parsed.data.role, ...trafficSourceFromForm(formData) } : {}),
            termsAcceptedAt: now,
            termsVersion: TERMS_VERSION,
            privacyVersion: PRIVACY_VERSION,
            marketingOptIn: parsed.data.marketingOptIn,
            marketingOptInAt: parsed.data.marketingOptIn ? now : null,
          }
        : {}),
    },
  });
  return { success: true };
}

/**
 * "ביטול" on the consent screen: an account that was only just created by the
 * social sign-in (no password, never accepted the terms) is deleted, so nothing
 * is kept without consent. The client signs out afterwards.
 */
export async function cancelSocialSignup(): Promise<{ success: true }> {
  const session = await auth();
  if (!session?.user) return { success: true };
  await prisma.user.deleteMany({
    where: { id: session.user.id, passwordHash: null, termsAcceptedAt: null, role: { not: "ADMIN" }, businesses: { none: {} } },
  });
  return { success: true };
}
