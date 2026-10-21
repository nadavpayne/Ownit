"use client";

import { PLANS, monthsLabel, planTotal, type Plan } from "@/lib/plans";
import { formatPrice } from "@/lib/format";

/** The three plan cards as a radio group: side by side from md up, stacked on phones. */
export function PlanPicker({ value, onChange }: { value: Plan["id"]; onChange: (id: Plan["id"]) => void }) {
  return (
    <fieldset className="grid gap-4 md:grid-cols-3">
      <legend className="sr-only">מסלול פרסום</legend>
      {PLANS.map((plan) => {
        const selected = plan.id === value;
        return (
          <label
            key={plan.id}
            className={`relative flex cursor-pointer flex-col rounded-2xl border-2 bg-white p-5 transition-shadow hover:shadow-md ${
              selected ? "border-brand-600 shadow-md ring-4 ring-brand-100" : plan.highlighted ? "border-brand-400" : "border-slate-200"
            } ${plan.highlighted ? "md:-my-2 md:py-7" : ""}`}
          >
            <input
              type="radio"
              name="plan"
              value={plan.id}
              checked={selected}
              onChange={() => onChange(plan.id)}
              className="absolute left-4 top-4 h-5 w-5 accent-brand-600"
            />
            {plan.highlighted && (
              <span className="absolute -top-3 right-4 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white shadow">
                מומלץ
              </span>
            )}
            <span className="text-lg font-extrabold text-slate-900">{monthsLabel(plan.months)}</span>
            <span className="mt-3 flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-brand-700">{formatPrice(plan.monthlyPrice)}</span>
              <span className="text-sm text-slate-500">לחודש</span>
            </span>
            <span className="mt-2 text-sm text-slate-600">התחייבות ל-{monthsLabel(plan.months)}</span>
            <span className="text-sm text-slate-600">
              סה&quot;כ לתקופה: <span className="font-semibold text-slate-800">{formatPrice(planTotal(plan))}</span>
            </span>
            {plan.badge && (
              <span className="mt-4 w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{plan.badge}</span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}
