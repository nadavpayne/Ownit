import { listingGroupSlugs } from "@/lib/listingTypeGroups";

// Order of the home page's "חיפוש לפי תחום" row (owner's choice, 26.12.2026):
// kiosks, then restaurants, then whichever other group has the most listings right now.

const FIRST_GROUP_SLUGS = ["kiosk-minimarket", "restaurants"];

type GroupedListing = { type: string; category: { group: { slug: string } } };

/** The groups in home page order. After the first three they keep the order they came in. */
export function homeCategoryOrder<T extends { slug: string }>(groups: T[], listings: GroupedListing[]): T[] {
  // Counted as on the group's own page: a franchise café counts for restaurants and for franchise
  const counts = new Map<string, number>();
  for (const listing of listings) {
    for (const slug of new Set(listingGroupSlugs(listing))) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }

  const first = FIRST_GROUP_SLUGS.flatMap((slug) => groups.filter((g) => g.slug === slug));
  const others = groups.filter((g) => !FIRST_GROUP_SLUGS.includes(g.slug));
  const most = Math.max(0, ...others.map((g) => counts.get(g.slug) ?? 0));
  const busiest = most > 0 ? others.find((g) => counts.get(g.slug) === most) : undefined;

  return [...first, ...(busiest ? [busiest] : []), ...others.filter((g) => g !== busiest)];
}
