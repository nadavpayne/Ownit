import type { PlanId as TierId } from "@/lib/pricing";

// Which package a listing shows as: its plan while it is paid and the 90 days haven't ended,
// otherwise "basic". Drives the bigger cards (TierCard), the order of results and "עסקים נבחרים".

export type TierFields = { tier: TierId; billingStatus: string; planEndsAt: Date | null };

/** Prisma filter: paid listings of this tier whose period is still running. */
export const activePlanWhere = (tier: TierId, now = new Date()) => ({ tier, billingStatus: "paid" as const, planEndsAt: { gt: now } });

const TIER_RANK: Record<TierId, number> = { fast: 0, featured: 1, basic: 2 };

/** The tier a listing shows as right now. */
export function activeTier(b: TierFields, now = new Date()): TierId {
  return b.billingStatus === "paid" && b.planEndsAt && b.planEndsAt > now ? b.tier : "basic";
}

/** Fast first, then featured, then basic; the order within a tier is kept (the sort is stable). */
export function sortByTier<T extends TierFields>(rows: T[], now = new Date()): T[] {
  return [...rows].sort((a, b) => TIER_RANK[activeTier(a, now)] - TIER_RANK[activeTier(b, now)]);
}
