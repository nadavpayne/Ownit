import Link from "next/link";
import { commitmentEnd, monthsLabel, type Plan } from "@/lib/plans";
import { formatPrice } from "@/lib/format";

const dateFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" });

/** Shown after a successful payment: the plan, the monthly charge and when the commitment ends. */
export function CheckoutSuccess({ plan, businessId, paidAt }: { plan: Plan; businessId: string; paidAt: Date }) {
  const rows = [
    ["מסלול", `פרסום ל-${monthsLabel(plan.months)}`],
    ["חיוב חודשי", `${formatPrice(plan.monthlyPrice)} (כולל מע"מ)`],
    ["סיום ההתחייבות", dateFormat.format(commitmentEnd(paidAt, plan.months))],
  ];

  return (
    <div className="mx-auto max-w-xl py-4 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">העסק שלך באוויר! 🎉</h1>
      <p className="mt-3 text-slate-600">
        המודעה נשמרה ועוברת בדיקה קצרה של צוות Ownit, כמו כל מודעה חדשה. נעדכן אותך במייל כשהיא תתפרסם.
      </p>

      <dl className="mt-8 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-start text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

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
