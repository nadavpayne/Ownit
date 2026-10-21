"use client";

import { monthsLabel, type Plan } from "@/lib/plans";
import { formatPrice } from "@/lib/format";
import { OrderSummary } from "./OrderSummary";
import { PaymentForm, type PayResult } from "./PaymentForm";
import type { CardFields } from "@/lib/validations/payment";

/** The wizard's payment screen: the card form beside the order summary, with the demo-mode tag. */
export function PaymentStep({
  plan,
  listingTitle,
  pay,
  onBack,
}: {
  plan: Plan;
  listingTitle: string;
  pay: (card: CardFields) => Promise<PayResult>;
  onBack: () => void;
}) {
  return (
    <div>
      <button type="button" onClick={onBack} className="text-sm font-semibold text-brand-700 hover:underline">
        → חזרה לבחירת המסלול
      </button>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">תשלום</h1>
        {/* shortcut: always shown while only the mock provider exists; tie it to the provider id when a real one is added */}
        <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
          מצב הדגמה – לא יבוצע חיוב
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        עבור המודעה &quot;{listingTitle}&quot; · מסלול {monthsLabel(plan.months)}
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_20rem]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900">פרטי כרטיס אשראי</h2>
          <PaymentForm amountLabel={`${formatPrice(plan.monthlyPrice)} לחודש`} pay={pay} />
        </section>
        <OrderSummary plan={plan} />
      </div>
    </div>
  );
}
