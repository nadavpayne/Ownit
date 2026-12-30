import { minListingsToIndex } from "@/lib/browse";
import { listingGroupSlugs } from "@/lib/listingTypeGroups";
import { CITY_SLUGS, browsePath } from "@/lib/seo/slugs";
import { SHARON_CITIES, SHARON_MIN_LISTINGS, SHARON_PATH } from "@/lib/seo/sharonPage";
import { typePageMinListings, typePath, typeSlugFor } from "@/lib/seo/typePages";

// Which category / city browse pages a listing shows on, and which of them are indexable.
// One rule for the sitemap and IndexNow. No DB, no UI.

/** What a listing needs to place it on browse pages. */
export type BrowseListing = { type: string; category: { slug: string; group: { slug: string } }; city: { name: string } };

/**
 * The city, area (השרון), category, category+city and type (פיצריות…) pages a live listing appears on, each with the live
 * listings it needs before it's indexed. A listing can be in more than one category
 * (a franchise café: restaurants and franchise).
 */
export function listingBrowsePages(listing: BrowseListing): { path: string; min: number }[] {
  const city = CITY_SLUGS[listing.city.name];
  const scopes = [
    ...(city ? [{ city }] : []),
    ...listingGroupSlugs(listing).flatMap((category) => [{ category }, ...(city ? [{ category, city }] : [])]),
  ];
  const type = typeSlugFor(listing.category.slug);
  return [
    ...scopes.map((scope) => ({ path: browsePath(scope), min: minListingsToIndex(scope) })),
    ...(SHARON_CITIES.includes(listing.city.name) ? [{ path: SHARON_PATH, min: SHARON_MIN_LISTINGS }] : []),
    ...(type ? [{ path: typePath(type), min: typePageMinListings(type) }] : []),
  ];
}

/** The browse pages of `listing` that `liveListings` (every live listing) make indexable. */
export function indexableBrowsePaths(listing: BrowseListing, liveListings: BrowseListing[]): string[] {
  const counts = new Map<string, number>();
  for (const live of liveListings) {
    for (const { path } of listingBrowsePages(live)) counts.set(path, (counts.get(path) ?? 0) + 1);
  }
  return listingBrowsePages(listing).filter(({ path, min }) => (counts.get(path) ?? 0) >= min).map(({ path }) => path);
}
