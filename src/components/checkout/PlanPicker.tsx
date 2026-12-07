"use client";

import { PRICING_PLANS, type PlanId } from "@/lib/pricing";
import { PlanTierCard } from "./PlanTierCard";

// Phones stack בסיסי (free) first, then מודגש, then מכירה מהירה (user, 07.12.2026); from md up the same order runs right to left.
const DESKTOP_ORDER: Record<PlanId, string> = { basic: "md:order-1", featured: "md:order-2", fast: "md:order-3" };

/** The three plan cards: stacked on phones, side by side from md up. */
export function PlanPicker({ selected, onSelect, fastFull = false }: { selected: PlanId; onSelect: (plan: PlanId) => void; fastFull?: boolean }) {
  return (
    <section aria-label="מסלולי פרסום" className="grid gap-5 md:grid-cols-3 md:gap-4">
      {PRICING_PLANS.map((plan) => (
        <PlanTierCard
          key={plan.id}
          plan={plan}
          selected={plan.id === selected}
          soldOut={fastFull && plan.id === "fast"}
          onSelect={() => onSelect(plan.id)}
          className={DESKTOP_ORDER[plan.id]}
        />
      ))}
    </section>
  );
}
