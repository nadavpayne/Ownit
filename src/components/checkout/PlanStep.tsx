"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { PLAN_INCLUDES, SOLD_STOPS_BILLING, getPlan, type Plan } from "@/lib/plans";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/Field";
import { PlanPicker } from "./PlanPicker";
import { OrderSummary } from "./OrderSummary";

/**
 * The add-business wizard's plan step: pick a plan, see the listing preview and the
 * summary, accept the terms, continue to payment. The wizard owns the state, so
 * going back and forth keeps the choice. `preview` is the listing card.
 */
export function PlanStep({
  planId,
  onPlanChange,
  accepted,
  onAcceptedChange,
  preview,
  onBack,
  onContinue,
}: {
  planId: Plan["id"];
  onPlanChange: (id: Plan["id"]) => void;
  accepted: boolean;
  onAcceptedChange: (accepted: boolean) => void;
  preview: ReactNode;
  onBack: () => void;
  onContinue: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const plan = getPlan(planId)!;

  function proceed() {
    if (!accepted) {
      setError("יש לאשר את תנאי השימוש ואת תנאי ההתחייבות כדי להמשיך");
      return;
    }
    onContinue();
  }

  return (
    <div className="space-y-8">
      <section className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
        <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
          ✓
        </span>
        <div>
          <h2 className="font-bold text-emerald-900">{SOLD_STOPS_BILLING.title}</h2>
          <p className="mt-1 text-sm text-emerald-900">{SOLD_STOPS_BILLING.body}</p>
          <p className="mt-1 text-sm text-emerald-800">{SOLD_STOPS_BILLING.how}</p>
        </div>
      </section>

      <PlanPicker value={planId} onChange={onPlanChange} />

      <section>
        <h2 className="text-base font-bold text-slate-900">כלול בכל המסלולים</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {PLAN_INCLUDES.map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-slate-700">
              <span aria-hidden="true" className="text-emerald-600">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-base font-bold text-slate-900">כך המודעה שלך תופיע באתר</h2>
          {/* A preview, not a link: clicks inside it do nothing */}
          <div className="pointer-events-none max-w-sm select-none" aria-hidden="true">
            {preview}
          </div>
        </section>
        <div className="space-y-4">
          <OrderSummary plan={plan} />
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => {
                onAcceptedChange(e.target.checked);
                setError(null);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
            />
            <span>
              קראתי ואני מסכים/ה ל
              {/* shortcut: links to the general terms; a dedicated commitment-terms page doesn't exist yet */}
              <Link href="/terms" target="_blank" className="font-semibold text-brand-700 underline underline-offset-2">
                תנאי השימוש ולתנאי ההתחייבות
              </Link>
            </span>
          </label>
          <ErrorText>{error}</ErrorText>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="outline" onClick={onBack}>
          חזרה לעריכת פרטי העסק
        </Button>
        <Button onClick={proceed} className="sm:min-w-56">
          המשך לתשלום
        </Button>
      </div>
    </div>
  );
}
