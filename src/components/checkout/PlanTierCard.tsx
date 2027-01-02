"use client";

import { BADGE_LABELS, formatInstallment, installmentsLabel, monthlyPrice, periodLabel, priceLabel, type PricingPlan } from "@/lib/pricing";
import { formatNumber } from "@/lib/format";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { PlanIllustration } from "./PlanIllustration";

/**
 * One plan: its illustration, the price for the whole period, the benefits and the select button. The whole card selects it.
 * With `action` (the /pricing page) the card doesn't select: `action` replaces the button.
 */
export function PlanTierCard({
  plan,
  selected = false,
  onSelect,
  action,
  footnote,
  slotsLeft,
  instagramFollowers = null,
  className = "",
}: {
  plan: PricingPlan;
  selected?: boolean;
  onSelect?: () => void;
  action?: ReactNode;
  /** A line under the benefits, e.g. when the listing goes live */
  footnote?: string;
  /** Places left on a capped plan (מכירה מהירה), shown on the card; at 0 it is greyed out and can't be picked */
  slotsLeft?: number;
  /** Live follower count, shown next to the Instagram benefits; null shows nothing */
  instagramFollowers?: number | null;
  className?: string;
}) {
  const soldOut = slotsLeft === 0;
  const recommended = plan.badge === "recommended";

  return (
    // shortcut: the click on the card is for pointers; keyboards and screen readers use the button below
    <article
      onClick={soldOut ? undefined : onSelect}
      className={`relative flex ${onSelect && !soldOut ? "cursor-pointer" : ""} ${soldOut ? "opacity-60" : ""} flex-col gap-4 rounded-2xl border-2 bg-white p-5 transition-shadow hover:shadow-md ${
        selected ? "border-brand-600 shadow-md ring-4 ring-brand-100" : recommended ? "border-brand-400" : "border-slate-200"
      } ${className}`}
    >
      {soldOut ? (
        <span className="absolute -top-3 right-4 rounded-full bg-slate-700 px-3 py-1 text-xs font-bold text-white shadow">מלא כרגע</span>
      ) : plan.badge && (
        <span
          className={`absolute -top-3 right-4 rounded-full px-3 py-1 text-xs font-bold text-white shadow ${
            recommended ? "bg-brand-600" : "bg-navy-900"
          }`}
        >
          {BADGE_LABELS[plan.badge]}
        </span>
      )}
      <PlanIllustration plan={plan.id} className="mx-auto h-32 w-auto" />
      <h3 className="text-lg font-extrabold text-slate-900">{plan.name}</h3>

      <div className="flex flex-col">
        {/* A paid plan is shown per month of its period (user, 17.12.2026), with the full price under it */}
        <span className="flex items-baseline gap-1">
          <span className="text-3xl font-extrabold text-brand-700">{plan.price === 0 ? priceLabel(0) : formatInstallment(monthlyPrice(plan))}</span>
          <span className="text-sm text-slate-500">/ {plan.price === 0 ? periodLabel(plan) : "לחודש"}</span>
        </span>
        {plan.price > 0 && (
          <span className="mt-1 text-xs text-slate-500">
            {priceLabel(plan.price)} ל-{periodLabel(plan)}, ב-{installmentsLabel(plan.maxInstallments)}, כולל מע״מ
          </span>
        )}
        {!!slotsLeft && (
          <span className="mt-2 w-fit rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700">
            {slotsLeft === 1 ? "נשאר מקום אחד בלבד" : `נשארו ${slotsLeft} מקומות בלבד`}
          </span>
        )}
      </div>

      <div className="flex-1 border-t border-slate-100 pt-4">
        {plan.includesLine && <p className="mb-2 text-sm font-semibold text-slate-900">{plan.includesLine}</p>}
        <ul className="space-y-2">
          {plan.benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2 text-sm text-slate-700">
              <span aria-hidden="true" className="text-emerald-600">✓</span>
              <span>
                {benefit}
                {instagramFollowers !== null && benefit.includes("אינסטגרם") && (
                  <span className="ms-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                    <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500 motion-reduce:animate-none" />
                    {formatNumber(instagramFollowers)} עוקבים
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {footnote && <p className="text-xs text-slate-500">{footnote}</p>}

      {soldOut ? (
        <p className="rounded-xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-600">כל המקומות תפוסים כרגע</p>
      ) : action ?? (
      <Button
        type="button"
        variant={selected ? "primary" : "outline"}
        aria-pressed={selected}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
        className="w-full"
      >
        {selected ? "המסלול נבחר ✓" : "בחירת המסלול"}
      </Button>
      )}
    </article>
  );
}
