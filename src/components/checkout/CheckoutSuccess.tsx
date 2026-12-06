import Link from "next/link";
import { getPricingPlan, type PlanId } from "@/lib/pricing";
import { OrderSummary } from "./OrderSummary";

/**
 * Shown once the listing is saved and its order placed, while card payment is not online yet:
 * the team sends a payment link on WhatsApp and marks it paid in the admin (actions/billingAdmin.ts).
 */
export function CheckoutSuccess({ planId, installments, businessId }: { planId: PlanId; installments: number; businessId: string }) {
  const plan = getPricingPlan(planId)!;
  return (
    <div className="mx-auto max-w-xl py-4 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{plan.price === 0 ? "המודעה נשלחה" : "ההזמנה התקבלה"}</h1>
      <p className="mt-3 text-slate-600">
        {plan.price === 0
          ? "המודעה עולה לאתר תוך 24 שעות, אחרי בדיקה קצרה של צוות Ownit. נעדכן אותך במייל כשהיא מתפרסמת."
          : "קישור לתשלום נשלח אליך בוואטסאפ, למספר הטלפון שמסרת. ברגע שהתשלום יושלם, המודעה תעלה לאתר, ונעדכן אותך במייל כשהיא מתפרסמת."}
      </p>

      <div className="mt-8 text-start">
        <OrderSummary plan={plan} installments={installments} />
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href={`/businesses/${businessId}`}
          className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
        >
          לצפייה במודעה
        </Link>
        <Link
          href="/my-businesses"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          לעסקים שלי
        </Link>
      </div>
    </div>
  );
}
