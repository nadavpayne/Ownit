import { prisma } from "@/lib/prisma";
import { PRICING_PLANS, getPricingPlan, parseInstallments, planEndDate } from "@/lib/pricing";
import { FAST_FULL_MESSAGE, isFastFull } from "@/lib/payments/fastCap";
import { cardcomConfigured, cardcomTerminal, createPaymentPage, getPaymentResult } from "@/lib/payments/cardcom";
import { absoluteUrl } from "@/lib/seo/site";
import { notifyAdminNewListing } from "@/lib/newListingNotice";

// Server code only (Prisma). The one place a listing's payment starts and ends. createCheckout records
// the order and, when Cardcom is set up, opens its hosted payment page; Cardcom's webhook ends in
// settleCardcomPayment. Without Cardcom it returns no page and the order is paid offline (billingAdmin).

// An admin's own מכירה מהירה order is charged 1 ₪ in one payment, to try the card payment end to end
// on the live site. Everyone else pays the plan's price.
const ADMIN_TEST_PRICE = 1;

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
  const chosenCount = parseInstallments(plan, installments);
  if (!chosenCount) return { ok: false, error: "מספר התשלומים לא תקין" };
  if (plan.id === "fast" && (await isFastFull(listingId))) return { ok: false, error: FAST_FULL_MESSAGE };

  const { seller } = await prisma.business.findUniqueOrThrow({ where: { id: listingId }, select: { seller: { select: { role: true } } } });
  const isTest = plan.id === "fast" && seller.role === "ADMIN";
  const amount = isTest ? ADMIN_TEST_PRICE : plan.price;
  const count = isTest ? 1 : chosenCount;

  const listing = await prisma.business.update({
    where: { id: listingId },
    data: { tier: plan.id, billingStatus: "pending", planAmount: amount, planInstallments: count, planAutoRenew: false },
    select: { listingNumber: true, contactName: true, contactEmail: true, contactPhone: true, useCustomContact: true, seller: { select: { fullName: true, email: true, phone: true } } },
  });
  // A free plan has nothing to pay: the order is settled now and goes to the admin's approval queue
  if (plan.price === 0) {
    await markCheckoutPaid(listingId);
    await notifyAdminNewListing(listingId).catch((error) => console.error("New-listing email failed", listingId, error));
    return { ok: true, amount: 0, installments: count, checkoutUrl: null };
  }
  if (!cardcomConfigured()) return { ok: true, amount, installments: count, checkoutUrl: null };

  // The receipt goes to the account holder, or to the listing's own contact if the seller set one
  const custom = listing.useCustomContact;
  const page = await createPaymentPage({
    orderId: listingId,
    amount,
    installments: count,
    productName: `חבילת ${plan.name} ל-4 חודשים – מודעה ${listing.listingNumber} ב-Ownit`,
    customer: {
      name: (custom && listing.contactName) || listing.seller.fullName,
      email: (custom && listing.contactEmail) || listing.seller.email,
      phone: (custom && listing.contactPhone) || listing.seller.phone,
    },
    successUrl: absoluteUrl(`/checkout/done?status=success&listing=${listingId}`),
    failedUrl: absoluteUrl(`/checkout/done?status=failed&listing=${listingId}`),
    webhookUrl: absoluteUrl("/api/payments/cardcom"),
  });
  return { ok: true, amount, installments: count, checkoutUrl: page.url };
}

/**
 * Cardcom's webhook: looks the payment page up with Cardcom itself and marks the order paid only if
 * it was charged, on our terminal, for this listing, at the order's amount or another plan's full price.
 * Safe to call twice (Cardcom may retry): a paid order stays as it is.
 */
export async function settleCardcomPayment(lowProfileId: string): Promise<"paid" | "already-paid" | "ignored"> {
  const result = await getPaymentResult(lowProfileId);
  if (!result.paid || !result.orderId || result.terminal !== cardcomTerminal()) return "ignored";
  const listing = await prisma.business.findUnique({
    where: { id: result.orderId },
    select: { billingStatus: true, planAmount: true },
  });
  if (!listing || listing.planAmount == null) return "ignored";
  if (listing.billingStatus === "paid") return "already-paid";
  // Paid on an older payment page, opened before the seller went back and switched plans: they get the plan they paid for
  const paidPlan = result.amount === listing.planAmount ? null : PRICING_PLANS.find((p) => p.price > 0 && p.price === result.amount);
  if (paidPlan) {
    await prisma.business.update({ where: { id: result.orderId }, data: { tier: paidPlan.id, planAmount: paidPlan.price } });
  } else if (result.amount !== listing.planAmount) {
    console.error("Cardcom amount mismatch", { listingId: result.orderId, charged: result.amount, expected: listing.planAmount });
    return "ignored";
  }
  await markCheckoutPaid(result.orderId);
  // A failed email must not fail the webhook: the payment is already recorded
  await notifyAdminNewListing(result.orderId).catch((error) => console.error("New-listing email failed", result.orderId, error));
  return "paid";
}

/** For the provider's webhook: the payment went through, so the plan's 120 days start now. */
export async function markCheckoutPaid(listingId: string, paidAt: Date = new Date()): Promise<void> {
  const listing = await prisma.business.findUniqueOrThrow({ where: { id: listingId }, select: { tier: true } });
  const plan = getPricingPlan(listing.tier)!;
  await prisma.business.update({
    where: { id: listingId },
    data: { billingStatus: "paid", planStartsAt: paidAt, planEndsAt: planEndDate(plan, paidAt) },
  });
}

/** For the provider's webhook: the payment was declined or abandoned. */
export async function markCheckoutFailed(listingId: string): Promise<void> {
  await prisma.business.update({ where: { id: listingId }, data: { billingStatus: "failed" } });
}
