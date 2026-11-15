"use client";

import { PRICING_PLANS, type PlanId } from "@/lib/pricing";
import { PlanTierCard } from "./PlanTierCard";

// Page order is the phone's (מכירה מהירה first); from md up the cards run בסיסי → מכירה מהירה, right to left.
const DESKTOP_ORDER: Record<PlanId, string> = { basic: "md:order-1", featured: "md:order-2", fast: "md:order-3" };

/** The three plan cards: stacked on phones, side by side from md up. */
export function PlanPicker({ selected, onSelect }: { selected: PlanId; onSelect: (plan: PlanId) => void }) {
  return (
    <section aria-label="מסלולי פרסום" className="grid gap-5 md:grid-cols-3 md:gap-4">
      {[...PRICING_PLANS].reverse().map((plan) => (
        <PlanTierCard
          key={plan.id}
          plan={plan}
          selected={plan.id === selected}
          onSelect={() => onSelect(plan.id)}
          className={DESKTOP_ORDER[plan.id]}
        />
      ))}
    </section>
  );
}
