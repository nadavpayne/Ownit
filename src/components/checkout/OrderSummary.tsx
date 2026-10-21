import { monthsLabel, planTotal, type Plan } from "@/lib/plans";
import { formatPrice } from "@/lib/format";

/** Order summary: plan, monthly charge, commitment and the auto-renew sentence. */
export function OrderSummary({ plan }: { plan: Plan }) {
  const rows = [
    ["מסלול", `פרסום ל-${monthsLabel(plan.months)}`],
    ["חיוב חודשי", `${formatPrice(plan.monthlyPrice)} (כולל מע"מ)`],
    ["תקופת התחייבות", monthsLabel(plan.months)],
    ["סה\"כ לתקופה", formatPrice(planTotal(plan))],
  ];
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h2 className="text-base font-bold text-slate-900">סיכום הזמנה</h2>
      <dl className="mt-3 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
        החיוב הראשון מתבצע היום, ולאחר מכן פעם בחודש. בתום {monthsLabel(plan.months)} המנוי מתחדש אוטומטית במחיר של{" "}
        {formatPrice(plan.monthlyPrice)} לחודש, וניתן לבטל את החידוש בכל עת מ&quot;העסקים שלי&quot;. ברגע שהעסק נמכר החיוב נעצר, גם
        באמצע תקופת ההתחייבות.
      </p>
    </section>
  );
}
