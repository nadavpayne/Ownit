"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPricingPlan, parseInstallments } from "@/lib/pricing";
import { createCheckout } from "@/lib/payments/checkout";
import { FAST_FULL_MESSAGE, isFastFull } from "@/lib/payments/fastCap";
import { createBusiness } from "@/actions/business";
import { PAID_TERMS_VERSION } from "@/content/legal/config";

export type StartCheckoutResult =
  | { success: true; businessId: string; checkoutUrl: string | null }
  | { success: false; error: string };

/**
 * "לתשלום" at the end of the add-business wizard: saves the listing exactly as createBusiness
 * always has (status PENDING), then starts its payment through createCheckout. The plan and
 * the amount come from the server's price config, never the form.
 */
export async function startCheckout(formData: FormData): Promise<StartCheckoutResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר כדי להעלות עסק" };

  const plan = getPricingPlan(formData.get("planId"));
  if (!plan) return { success: false, error: "יש לבחור מסלול פרסום" };
  const installments = parseInstallments(plan, formData.get("installments"));
  if (!installments) return { success: false, error: "מספר התשלומים לא תקין" };
  if (formData.get("termsAccepted") !== "true") return { success: false, error: "יש לאשר את התקנון ואת תנאי הפרסום בתשלום" };
  // Before the listing is saved, so a full מכירה מהירה doesn't leave a listing behind without an order
  if (plan.id === "fast" && (await isFastFull())) return { success: false, error: FAST_FULL_MESSAGE };

  const created = await createBusiness(formData);
  if (!created.success) return created;

  // Which "פרסום בתשלום" terms the seller agreed to, and when: the record if a refund is ever disputed
  await prisma.business
    .update({ where: { id: created.businessId }, data: { paidTermsVersion: PAID_TERMS_VERSION, paidTermsAcceptedAt: new Date() } })
    .catch((error) => console.error("Could not record the terms consent on listing", created.businessId, error));

  const checkout = await createCheckout(created.businessId, plan.id, installments).catch(
    () => ({ ok: false, error: "לא הצלחנו לפתוח את התשלום. נסו שוב בעוד רגע." }) as const
  );
  if (!checkout.ok) {
    // The listing is saved but its order isn't: mark it so it can't be published unpaid
    await prisma.business.update({ where: { id: created.businessId }, data: { billingStatus: "failed" } }).catch(() => {});
    return { success: false, error: checkout.error };
  }
  return { success: true, businessId: created.businessId, checkoutUrl: checkout.checkoutUrl };
}

/**
 * "לנסות שוב" after a payment that didn't go through: opens a new Cardcom page for the same order
 * (same plan, installments and amount, from what was saved). Only the listing's owner, and only
 * while the order is unpaid.
 */
export async function retryCheckout(businessId: string): Promise<{ success: true; checkoutUrl: string | null } | { success: false; error: string }> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר כדי לשלם" };
  const listing = await prisma.business.findUnique({
    where: { id: businessId },
    select: { sellerId: true, tier: true, billingStatus: true, planInstallments: true },
  });
  if (!listing || listing.sellerId !== session.user.id) return { success: false, error: "המודעה לא נמצאה" };
  if (listing.billingStatus !== "pending" && listing.billingStatus !== "failed") {
    return { success: false, error: "אין למודעה הזו תשלום פתוח" };
  }
  const checkout = await createCheckout(businessId, listing.tier, listing.planInstallments ?? 1).catch(
    () => ({ ok: false, error: "לא הצלחנו לפתוח את התשלום. נסו שוב בעוד רגע." }) as const
  );
  return checkout.ok ? { success: true, checkoutUrl: checkout.checkoutUrl } : { success: false, error: checkout.error };
}

/**
 * Payment for a saved, unpaid listing from /checkout/pay, where the seller may pick another plan.
 * Only the listing's owner. The amount comes from the server's price config, as in startCheckout.
 */
export async function resumeCheckout(businessId: string, formData: FormData): Promise<StartCheckoutResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "יש להתחבר כדי לשלם" };
  if (formData.get("termsAccepted") !== "true") return { success: false, error: "יש לאשר את התקנון ואת תנאי הפרסום בתשלום" };

  const listing = await prisma.business.findUnique({ where: { id: businessId }, select: { sellerId: true, billingStatus: true } });
  if (!listing || listing.sellerId !== session.user.id) return { success: false, error: "המודעה לא נמצאה" };
  if (listing.billingStatus === "paid") return { success: false, error: "המודעה הזו כבר שולמה. אין צורך לשלם שוב." };
  if (listing.billingStatus !== "pending" && listing.billingStatus !== "failed") {
    return { success: false, error: "אין למודעה הזו תשלום פתוח" };
  }

  const checkout = await createCheckout(businessId, String(formData.get("planId")), Number(formData.get("installments"))).catch(
    () => ({ ok: false, error: "לא הצלחנו לפתוח את התשלום. נסו שוב בעוד רגע." }) as const
  );
  if (!checkout.ok) return { success: false, error: checkout.error };
  await prisma.business
    .update({ where: { id: businessId }, data: { paidTermsVersion: PAID_TERMS_VERSION, paidTermsAcceptedAt: new Date() } })
    .catch((error) => console.error("Could not record the terms consent on listing", businessId, error));
  return { success: true, businessId, checkoutUrl: checkout.checkoutUrl };
}
