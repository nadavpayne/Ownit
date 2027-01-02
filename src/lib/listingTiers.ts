import type { PlanId as TierId } from "@/lib/pricing";

// Which package a listing shows as. A paid package counts while its 120 days run. On top of that, the
// listings in the home page's "עסקים נבחרים" show as מכירה מהירה and a fixed list shows as מודגש, without
// paying (owner's choice, 2026-11-15, confirmed 26.12.2026). Paying listings always come before those.
// Drives the bigger cards (TierCard), the order of results and "עסקים נבחרים".

export type TierFields = { id: string; listingNumber: number; tier: TierId; billingStatus: string; planStartsAt: Date | null; planEndsAt: Date | null };

/**
 * Shown in "עסקים נבחרים" after the paying מכירה מהירה listings, in this order (owner's choice,
 * 2026-11-15). Each one takes a place that can't be sold (lib/payments/fastCap). While they are there, the results show them as מכירה מהירה too.
 */
export const SHOWCASE_FAST_ORDER = [1047, 1007, 1022, 1020];

/** Show as מודגש in the results without paying (owner's choice, 2026-11-15). */
const SHOWCASE_FEATURED = [1054, 1023, 1053, 1032, 1044, 1046];

const DAY_MS = 24 * 60 * 60 * 1000;
/** How often each package is bumped to the top of its own group. */
const BUMP_EVERY_MS: Record<TierId, number | null> = { fast: DAY_MS, featured: 7 * DAY_MS, basic: null };

/** Prisma filter: paid listings of this tier whose period is still running. */
export const activePlanWhere = (tier: TierId, now = new Date()) => ({ tier, billingStatus: "paid" as const, planEndsAt: { gt: now } });

const TIER_RANK: Record<TierId, number> = { fast: 0, featured: 1, basic: 2 };

/** The package a listing is paying for right now: its tier while the period runs, else basic. */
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

/** The tier a listing shows as: its running package, or higher if it is on the home page (`homeIds`) or the showcase list. */
export function shownTier(b: TierFields, homeIds: readonly string[], now = new Date()): TierId {
  const paid = activeTier(b, now);
  if (paid === "fast" || homeIds.includes(b.id)) return "fast";
  return SHOWCASE_FEATURED.includes(b.listingNumber) ? "featured" : paid;
}

/**
 * Adds `shownTier` to each row and sorts: fast first, then featured, then basic. Inside a tier the paying
 * listings are first, last bumped first; then the ones from the home page in its order. The rest keep
 * their order (the sort is stable).
 */
export function sortByTier<T extends TierFields>(rows: T[], homeIds: readonly string[], now = new Date()): (T & { shownTier: TierId })[] {
  return withShownTier(rows, homeIds, now).sort(
    (a, b) =>
      TIER_RANK[a.shownTier] - TIER_RANK[b.shownTier] ||
      TIER_RANK[activeTier(a, now)] - TIER_RANK[activeTier(b, now)] ||
      lastBump(b, now) - lastBump(a, now) ||
      homeIds.indexOf(a.id) - homeIds.indexOf(b.id)
  );
}

/** Adds `shownTier` to each row, in the same order. */
export function withShownTier<T extends TierFields>(rows: T[], homeIds: readonly string[], now = new Date()): (T & { shownTier: TierId })[] {
  return rows.map((row) => ({ ...row, shownTier: shownTier(row, homeIds, now) }));
}
