import type { Metadata } from "next";
import Link from "next/link";
import { GO_LIVE_TEXT } from "@/lib/pricing";
import { RetryPaymentButton } from "@/components/checkout/RetryPaymentButton";

export const metadata: Metadata = { title: "תשלום", robots: { index: false } };

const BUTTON = "inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold";

/**
 * Where Cardcom sends the seller back after its payment page. Only words: whether the order is
 * paid is decided by the webhook (api/payments/cardcom), never by this URL.
 */
export default async function CheckoutDonePage({ searchParams }: { searchParams: Promise<{ status?: string; listing?: string }> }) {
  const { status, listing } = await searchParams;
  const ok = status === "success";
  return (
    <div className="mx-auto max-w-xl px-4 py-12 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{ok ? "התשלום התקבל, תודה" : "התשלום לא הושלם"}</h1>
      <p className="mt-3 text-slate-600">
        {ok
          ? `${GO_LIVE_TEXT} קבלה נשלחה אליך במייל.`
          : "לא חויבת. אפשר לנסות שוב עכשיו, עם אותו כרטיס או עם כרטיס אחר. המודעה נשמרה ומחכה לתשלום."}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {!ok && listing && <RetryPaymentButton businessId={listing} className={`${BUTTON} bg-brand-600 text-white hover:bg-brand-700`} />}
        <Link href="/my-businesses" className={`${BUTTON} ${ok ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-slate-300 text-slate-700 hover:bg-slate-50"}`}>
          לעסקים שלי
        </Link>
      </div>
    </div>
  );
}
