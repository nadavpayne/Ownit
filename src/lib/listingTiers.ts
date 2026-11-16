import type { PlanId as TierId } from "@/lib/pricing";

// Which package a listing shows as. A paid package counts while its 120 days run; on top of that,
// a fixed showcase list (chosen by the owner, 2026-11-15) shows as מכירה מהירה / מודגש without paying.
// Drives the bigger cards (TierCard), the order of results and "עסקים נבחרים".

export type TierFields = { listingNumber: number; tier: TierId; billingStatus: string; planEndsAt: Date | null };

/** Showcase מכירה מהירה listings, in the order they fill "עסקים נבחרים" on the home page. */
export const SHOWCASE_FAST_ORDER = [1047, 1007, 1022, 1020, 1046];

/** Showcase מודגש listings. */
export const SHOWCASE_FEATURED = [1054, 1023, 1053, 1032, 1044];

const SHOWCASE_TIERS: Record<number, TierId> = {
  ...Object.fromEntries(SHOWCASE_FEATURED.map((n) => [n, "featured" as const])),
  ...Object.fromEntries(SHOWCASE_FAST_ORDER.map((n) => [n, "fast" as const])),
};

/** Prisma filter: paid listings of this tier whose period is still running. */
export const activePlanWhere = (tier: TierId, now = new Date()) => ({ tier, billingStatus: "paid" as const, planEndsAt: { gt: now } });

const TIER_RANK: Record<TierId, number> = { fast: 0, featured: 1, basic: 2 };

/** The tier a listing shows as right now: the higher of its running paid package and the showcase list. */
export function activeTier(b: TierFields, now = new Date()): TierId {
  const paid = b.billingStatus === "paid" && b.planEndsAt && b.planEndsAt > now ? b.tier : "basic";
  const showcase = SHOWCASE_TIERS[b.listingNumber] ?? "basic";
  return TIER_RANK[paid] <= TIER_RANK[showcase] ? paid : showcase;
}

/** Fast first, then featured, then basic; the order within a tier is kept (the sort is stable). */
export function sortByTier<T extends TierFields>(rows: T[], now = new Date()): T[] {
  return [...rows].sort((a, b) => TIER_RANK[activeTier(a, now)] - TIER_RANK[activeTier(b, now)]);
}
