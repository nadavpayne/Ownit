import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BusinessCard } from "@/components/business/BusinessCard";
import { ResumeCheckout } from "@/components/checkout/ResumeCheckout";
import { PAID_TERMS_VERSION } from "@/content/legal/config";
import { auth } from "@/lib/auth";
import { getInstagramFollowers } from "@/lib/instagramFollowers";
import { fastSlotsLeft } from "@/lib/payments/fastCap";
import { payPath } from "@/lib/payments/leaveForPayment";
import { DEFAULT_PLAN, getPricingPlan, parseInstallments } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { CARD_SELECT } from "@/lib/queries";

export const metadata: Metadata = { title: "בחירת מסלול ותשלום", robots: { index: false } };

/** The last step for a saved listing that isn't paid yet. The back button on Cardcom's page lands here. */
export default async function PayPage({ searchParams }: { searchParams: Promise<{ listing?: string | string[] }> }) {
  const { listing: id } = await searchParams;
  if (typeof id !== "string") redirect("/my-businesses");
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(payPath(id))}`);

  const listing = await prisma.business.findUnique({
    where: { id },
    select: { ...CARD_SELECT, sellerId: true, planInstallments: true, paidTermsVersion: true },
  });
  const unpaid = listing?.billingStatus === "pending" || listing?.billingStatus === "failed";
  if (!listing || listing.sellerId !== session.user.id || !unpaid) redirect("/my-businesses");

  const [slotsLeft, instagramFollowers] = await Promise.all([fastSlotsLeft(id), getInstagramFollowers()]);
  const saved = getPricingPlan(listing.tier);
  const plan = saved && !(saved.id === "fast" && slotsLeft === 0) ? saved : getPricingPlan(DEFAULT_PLAN)!;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p role="status" className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
        ✓ המודעה שלך שמורה, עם כל הפרטים והתמונות. נשאר רק לבחור מסלול ולשלם.
      </p>
      <ResumeCheckout
        businessId={id}
        initialChoice={{
          planId: plan.id,
          installments: parseInstallments(plan, listing.planInstallments) ?? plan.maxInstallments,
          // Already accepted for this listing, unless the terms changed since
          termsAccepted: listing.paidTermsVersion === PAID_TERMS_VERSION,
        }}
        fastSlotsLeft={slotsLeft}
        instagramFollowers={instagramFollowers}
        preview={<BusinessCard business={listing} />}
      />
    </div>
  );
}
