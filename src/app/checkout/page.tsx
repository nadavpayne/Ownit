import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { DEFAULT_PLAN, getPricingPlan } from "@/lib/pricing";
import { FAST_FULL_MESSAGE, isFastFull } from "@/lib/payments/fastCap";

export const metadata: Metadata = {
  title: "תשלום",
  robots: { index: false },
};

/** /checkout?plan=…: the payment page for one package (an unknown plan falls back to the recommended one). */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const plan = getPricingPlan((await searchParams).plan) ?? getPricingPlan(DEFAULT_PLAN)!;
  const full = plan.id === "fast" && (await isFastFull());
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">תשלום על חבילת {plan.name}</h1>
      <p className="mt-2 text-sm text-slate-600">
        רוצים חבילה אחרת?{" "}
        <Link href="/pricing" className="font-semibold text-brand-700 underline underline-offset-2">
          לכל החבילות
        </Link>
      </p>
      <div className="mt-6">
        {full ? (
          <p className="rounded-2xl bg-slate-50 p-5 text-slate-700">{FAST_FULL_MESSAGE}</p>
        ) : (
          <CheckoutForm planId={plan.id} />
        )}
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        <Link href="/terms" className="hover:underline">
          תקנון
        </Link>{" "}
        ·{" "}
        <Link href="/refund-policy" className="hover:underline">
          מדיניות ביטולים
        </Link>{" "}
        ·{" "}
        <Link href="/privacy" className="hover:underline">
          מדיניות פרטיות
        </Link>
      </p>
    </div>
  );
}
