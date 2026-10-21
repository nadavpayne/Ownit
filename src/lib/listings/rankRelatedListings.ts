import type { ListingPrice } from "@/lib/format";

/** The fields the ranking needs from the current listing and from each candidate. */
export type RankableListing = {
  id: string;
  type: string;
  categoryId: string;
  cityId: string;
  city: { name: string };
  price: ListingPrice;
  isFeatured?: boolean;
  createdAt?: Date;
};

export type RelatedContext = {
  current: RankableListing;
  // City names in the current listing's region (from lib/regions); empty when the city has no region
  regionCities: ReadonlySet<string>;
};

export const RELATED_MAX = 8;
export const RELATED_MIN = 2;

/** Converts a listing price to a number, or null when it's "מחיר לפי פנייה". */
function priceOf(price: ListingPrice) {
  return price == null ? null : Number(price);
}

/**
 * The best tier (1 = closest match) a candidate falls in, or null if it matches none:
 * 1 same category + city, 2 same category + region, 3 same category,
 * 4 price within ±50% + same city or region, 5 any listing of the same deal type.
 * The same deal type is required in every tier.
 */
export function relatedTier(candidate: RankableListing, { current, regionCities }: RelatedContext) {
  if (candidate.id === current.id || candidate.type !== current.type) return null;
  const sameCity = candidate.cityId === current.cityId;
  const sameRegion = regionCities.has(candidate.city.name);
  if (candidate.categoryId === current.categoryId) {
    if (sameCity) return 1;
    if (sameRegion) return 2;
    return 3;
  }
  const target = priceOf(current.price);
  const price = priceOf(candidate.price);
  if (target != null && price != null && Math.abs(price - target) <= target * 0.5 && (sameCity || sameRegion)) {
    return 4;
  }
  return 5;
}

/**
 * Picks up to RELATED_MAX related listings from a candidate pool: deduped, best tier first,
 * then featured, then closest price, then newest. Returns each pick with its tier.
 */
export function rankRelatedListings<T extends RankableListing>(candidates: T[], ctx: RelatedContext) {
  const target = priceOf(ctx.current.price);
  const distance = (l: T) => {
    const price = priceOf(l.price);
    return target == null ? 0 : price == null ? Infinity : Math.abs(price - target);
  };

  const byId = new Map<string, { listing: T; tier: number }>();
  for (const listing of candidates) {
    const tier = relatedTier(listing, ctx);
    if (tier != null && !byId.has(listing.id)) byId.set(listing.id, { listing, tier });
  }

  return [...byId.values()]
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        Number(!!b.listing.isFeatured) - Number(!!a.listing.isFeatured) ||
        distance(a.listing) - distance(b.listing) ||
        (b.listing.createdAt?.getTime() ?? 0) - (a.listing.createdAt?.getTime() ?? 0)
    )
    .slice(0, RELATED_MAX);
}
