"use client";

import { PRICING_PLANS, type PlanId } from "@/lib/pricing";
import { PlanTierCard } from "./PlanTierCard";

/** The three plan cards in PRICING_PLANS order (most expensive first): stacked on phones, right to left from md up. */
export function PlanPicker({
  selected,
  onSelect,
  fastSlotsLeft,
  instagramFollowers,
}: {
  selected: PlanId;
  onSelect: (plan: PlanId) => void;
  fastSlotsLeft?: number;
  instagramFollowers?: number | null;
}) {
  return (
    <section aria-label="מסלולי פרסום" className="grid gap-5 md:grid-cols-3 md:gap-4">
      {PRICING_PLANS.map((plan) => (
        <PlanTierCard
          key={plan.id}
          plan={plan}
          selected={plan.id === selected}
          slotsLeft={plan.id === "fast" ? fastSlotsLeft : undefined}
          onSelect={() => onSelect(plan.id)}
          instagramFollowers={instagramFollowers}
        />
      ))}
    </section>
  );
}
