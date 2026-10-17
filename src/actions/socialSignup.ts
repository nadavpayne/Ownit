"use server";

import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/content/legal/config";

// The consent screen (/complete-signup) that a Google / Apple sign-up passes
// through once, before using the site: 18+, terms and privacy (required, saved
// with their versions like the email sign-up), and the newsletter separately.

const consentSchema = z.object({
  fullName: z.string().trim().min(2, "יש להזין שם מלא").max(100, "השם ארוך מדי"),
  role: z.enum(["BUYER", "SELLER"]),
  acceptTerms: z.literal(true, { error: "ההרשמה מגיל 18 בלבד. יש לאשר את ההצהרה, את התקנון ואת מדיניות הפרטיות" }),
  marketingOptIn: z.boolean(),
});

export type CompleteSignupResult = { success: true } | { success: false; error: string };

export async function completeSocialSignup(formData: FormData): Promise<CompleteSignupResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר מחדש" };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, role: true, passwordHash: true, termsAcceptedAt: true },
  });
  if (!user) return { success: false, error: "החשבון לא נמצא" };
  if (user.termsAcceptedAt) return { success: true };

  // A brand-new social account also picks its name and buyer/seller here. An
  // existing account that just linked Google / Apple keeps both.
  const isNew = !user.passwordHash && user.role !== "ADMIN";
  const parsed = consentSchema.safeParse({
    fullName: isNew ? formData.get("fullName") : user.fullName || "—",
    role: isNew ? formData.get("role") : "BUYER",
    acceptTerms: formData.get("acceptTerms") === "on",
    marketingOptIn: formData.get("marketingOptIn") === "on",
  });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };

  const now = new Date();
  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(isNew ? { fullName: parsed.data.fullName, role: parsed.data.role } : {}),
      termsAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      marketingOptIn: parsed.data.marketingOptIn,
      marketingOptInAt: parsed.data.marketingOptIn ? now : null,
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
