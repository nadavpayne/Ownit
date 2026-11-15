import { installmentBreakdown, installmentsLabel, periodLabel, type PricingPlan } from "@/lib/pricing";
import { formatPrice } from "@/lib/format";

/** Order summary: the plan, its period, the total, the number of payments and the renewal price. */
export function OrderSummary({
  plan,
  installments,
  onInstallmentsChange,
}: {
  plan: PricingPlan;
  installments: number;
  /** Omit to show the count without letting it change */
  onInstallmentsChange?: (installments: number) => void;
}) {
  const counts = Array.from({ length: plan.maxInstallments }, (_, i) => i + 1);
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h2 className="text-base font-bold text-slate-900">סיכום הזמנה</h2>
      <dl className="mt-3 space-y-2 text-sm">
        <Row label="מסלול" value={plan.name} />
        <Row label="תקופה" value={`${periodLabel(plan)} (${plan.durationDays} יום)`} />
        <Row label="סה״כ לתשלום" value={`${formatPrice(plan.price)} (כולל מע״מ)`} />
        <div className="flex items-center justify-between gap-4">
          <dt className="text-slate-600">
            <label htmlFor="installments">תשלומים</label>
          </dt>
          <dd className="font-semibold text-slate-900">
            {onInstallmentsChange ? (
              <select
                id="installments"
                value={installments}
                onChange={(e) => onInstallmentsChange(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-base font-semibold md:text-sm"
              >
                {counts.map((n) => (
                  <option key={n} value={n}>
                    {installmentsLabel(n)}
                  </option>
                ))}
              </select>
            ) : (
              installmentsLabel(installments)
            )}
          </dd>
        </div>
        <Row label="סכום כל תשלום" value={installmentBreakdown(plan.price, installments)} />
      </dl>
      <p className="mt-4 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
        תשלום אחד מראש לכל התקופה, אפשר לחלק עד {plan.maxInstallments} תשלומים ללא ריבית. בסוף התקופה אפשר לחדש ב-
        {formatPrice(plan.renewalPrice)} (כולל מע״מ).
      </p>
    </section>
  );
}

/** One label and value line of the summary. */
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-600">{label}</dt>
      <dd className="font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
