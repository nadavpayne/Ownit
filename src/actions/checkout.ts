"use server";

import { auth } from "@/lib/auth";
import { getPlan } from "@/lib/plans";
import { getPaymentProvider } from "@/lib/payments";
import { parseCardFields, type CardFieldErrors } from "@/lib/validations/payment";
import { createBusiness } from "@/actions/business";

export type PayAndPublishResult =
  | { success: true; businessId: string }
  | { success: false; error: string; fieldErrors?: CardFieldErrors };

const CARD_KEYS = ["cardNumber", "cardExpiry", "cardCvv", "cardHolderName", "cardHolderId"] as const;

/**
 * The last step of the add-business wizard: charges the chosen plan through the
 * PaymentProvider and, only if the charge succeeds, saves the listing exactly as
 * createBusiness always has. A declined card saves nothing. The card details are
 * passed to the provider and dropped; they are never stored or logged.
 */
export async function payAndPublish(formData: FormData): Promise<PayAndPublishResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר כדי להעלות עסק" };

  const plan = getPlan(String(formData.get("planId") ?? ""));
  if (!plan) return { success: false, error: "יש לבחור מסלול פרסום" };
  if (formData.get("termsAccepted") !== "true") {
    return { success: false, error: "יש לאשר את תנאי השימוש ואת תנאי ההתחייבות" };
  }

  const parsed = parseCardFields({
    number: String(formData.get("cardNumber") ?? ""),
    expiry: String(formData.get("cardExpiry") ?? ""),
    cvv: String(formData.get("cardCvv") ?? ""),
    holderName: String(formData.get("cardHolderName") ?? ""),
    holderId: String(formData.get("cardHolderId") ?? ""),
  });
  // The card leaves the request here: nothing after this point (createBusiness included) sees it
  CARD_KEYS.forEach((key) => formData.delete(key));
  if (!parsed.ok) return { success: false, error: "יש לתקן את פרטי הכרטיס", fieldErrors: parsed.fieldErrors };

  const charge = await getPaymentProvider().startSubscription({
    // shortcut: no Subscription record yet (demo, no DB changes), so the reference is a one-off id; a real provider needs a stored subscription to match its webhooks to
    reference: `ownit_${crypto.randomUUID()}`,
    monthlyAmount: plan.monthlyPrice,
    months: plan.months,
    description: `Ownit – פרסום מודעה ל-${plan.months} חודשים`,
    card: parsed.card,
  });
  if (!charge.ok) return { success: false, error: charge.error };

  const created = await createBusiness(formData);
  if (!created.success) return created;
  return { success: true, businessId: created.businessId };
}
