import type { PlanId as TierId } from "@/lib/pricing";

// Which package a listing shows as, while its paid 120 days run. Drives the bigger cards (TierCard),
// the order of results and "עסקים נבחרים".

export type TierFields = { tier: TierId; billingStatus: string; planStartsAt: Date | null; planEndsAt: Date | null };

/**
 * Fill the places in "עסקים נבחרים" that paying מכירה מהירה listings leave free, in this order (owner's
 * choice, 2026-11-15). Only there: in the results they are ordinary listings (since 26.12.2026).
 */
export const SHOWCASE_FAST_ORDER = [1047, 1007, 1022, 1020];

const DAY_MS = 24 * 60 * 60 * 1000;
/** How often each package is bumped to the top of its own group. */
const BUMP_EVERY_MS: Record<TierId, number | null> = { fast: DAY_MS, featured: 7 * DAY_MS, basic: null };

/** Prisma filter: paid listings of this tier whose period is still running. */
export const activePlanWhere = (tier: TierId, now = new Date()) => ({ tier, billingStatus: "paid" as const, planEndsAt: { gt: now } });

const TIER_RANK: Record<TierId, number> = { fast: 0, featured: 1, basic: 2 };

/** The tier a listing shows as right now: its package while the period runs, else basic. */
export function activeTier(b: TierFields, now = new Date()): TierId {
  return b.billingStatus === "paid" && b.planEndsAt && b.planEndsAt > now ? b.tier : "basic";
}

/**
 * When the listing was last bumped (ms): the latest whole step of its package since it started, so no
 * job has to run. Listings that started at different hours take turns at the top. 0 for basic.
 */
export function lastBump(b: TierFields, now = new Date()): number {
  const every = BUMP_EVERY_MS[activeTier(b, now)];
  if (!every || !b.planStartsAt) return 0;
  const start = b.planStartsAt.getTime();
  return start + Math.floor((now.getTime() - start) / every) * every;
}

/** Fast first, then featured, then basic. Inside fast and featured the last bumped is first; basic keeps its order (the sort is stable). */
export function sortByTier<T extends TierFields>(rows: T[], now = new Date()): T[] {
  return [...rows].sort(
    (a, b) => TIER_RANK[activeTier(a, now)] - TIER_RANK[activeTier(b, now)] || lastBump(b, now) - lastBump(a, now)
  );
}
