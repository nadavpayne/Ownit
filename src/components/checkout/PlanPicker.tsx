"use client";

import { PRICING_PLANS, type PlanId } from "@/lib/pricing";
import { PlanTierCard } from "./PlanTierCard";

/** The three plan cards in PRICING_PLANS order (most expensive first): stacked on phones, right to left from md up. */
export function PlanPicker({
  selected,
  onSelect,
  fastFull = false,
  instagramFollowers,
}: {
  selected: PlanId;
  onSelect: (plan: PlanId) => void;
  fastFull?: boolean;
  instagramFollowers?: number | null;
}) {
  return (
    <section aria-label="מסלולי פרסום" className="grid gap-5 md:grid-cols-3 md:gap-4">
      {PRICING_PLANS.map((plan) => (
        <PlanTierCard
          key={plan.id}
          plan={plan}
          selected={plan.id === selected}
          soldOut={fastFull && plan.id === "fast"}
          onSelect={() => onSelect(plan.id)}
          instagramFollowers={instagramFollowers}
        />
      ))}
    </section>
  );
}
