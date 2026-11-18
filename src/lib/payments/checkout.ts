import { prisma } from "@/lib/prisma";
import { getPricingPlan, parseInstallments, planEndDate } from "@/lib/pricing";
import { FAST_FULL_MESSAGE, isFastFull } from "@/lib/payments/fastCap";
import { sendPurchaseToMeta } from "@/lib/metaConversions";

// Server code only (Prisma). The one place a listing's payment starts and ends. No payment provider is connected yet:
// createCheckout records the order and returns no payment page. A provider's hosted payment
// page plugs in here, and its webhook calls markCheckoutPaid / markCheckoutFailed.

export type CheckoutResult =
  | { ok: true; amount: number; installments: number; checkoutUrl: string | null }
  | { ok: false; error: string };

/**
 * Starts paying for a listing: checks the plan and installments against the price config
 * (never trusting the caller's amount), and saves the order on the listing as "pending".
 * A pending listing is not published (see actions/moderation.ts).
 */
export async function createCheckout(listingId: string, planId: string, installments: number): Promise<CheckoutResult> {
  const plan = getPricingPlan(planId);
  if (!plan) return { ok: false, error: "יש לבחור מסלול פרסום" };
  const count = parseInstallments(plan, installments);
  if (!count) return { ok: false, error: "מספר התשלומים לא תקין" };
  if (plan.id === "fast" && (await isFastFull(listingId))) return { ok: false, error: FAST_FULL_MESSAGE };

  await prisma.business.update({
    where: { id: listingId },
    data: { tier: plan.id, billingStatus: "pending", planAmount: plan.price, planInstallments: count, planAutoRenew: false },
  });
  // shortcut: stub until a provider is chosen; it will create the hosted payment page here and return its URL
  return { ok: true, amount: plan.price, installments: count, checkoutUrl: null };
}

/**
 * For the provider's webhook: the payment went through, so the plan's 120 days start now.
 * Also tells Meta about the sale (Purchase, Conversions API), the first time it is marked paid.
 */
export async function markCheckoutPaid(listingId: string, paidAt: Date = new Date()): Promise<void> {
  const listing = await prisma.business.findUniqueOrThrow({
    where: { id: listingId },
    select: { tier: true, billingStatus: true, planAmount: true, metaFbp: true, metaFbc: true },
  });
  const plan = getPricingPlan(listing.tier)!;
  await prisma.business.update({
    where: { id: listingId },
    data: { billingStatus: "paid", planStartsAt: paidAt, planEndsAt: planEndDate(plan, paidAt) },
  });
  if (listing.billingStatus !== "paid") await sendPurchaseToMeta({ id: listingId, ...listing }, paidAt);
}

/** For the provider's webhook: the payment was declined or abandoned. */
export async function markCheckoutFailed(listingId: string): Promise<void> {
  await prisma.business.update({ where: { id: listingId }, data: { billingStatus: "failed" } });
}
