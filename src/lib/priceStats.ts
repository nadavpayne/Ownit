type PricedListing = { price: { toString(): string } | null; type: string; category?: { slug: string } };

/**
 * Category slugs that are real estate rather than a business (an office building, a warehouse):
 * their prices are on another scale (45,000,000 ₪) and would distort a city's business prices.
 */
export const REAL_ESTATE_CATEGORIES = new Set(["offices", "warehouses"]);

/** True for a listing in a real-estate category. */
export const isRealEstate = (listing: PricedListing) => !!listing.category && REAL_ESTATE_CATEGORIES.has(listing.category.slug);

/**
 * Asking-price facts for a set of listings, from the ones with a public sale price:
 * "מחיר לפי פנייה" (null), rentals (a monthly price) and real estate are left out.
 * null when none has one.
 */
export function priceStats(listings: PricedListing[]) {
  const prices = listings
    .filter((l) => l.price != null && l.type !== "RENT" && !isRealEstate(l))
    .map((l) => Number(l.price))
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  if (prices.length === 0) return null;
  const mid = Math.floor(prices.length / 2);
  const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
  return { priced: prices.length, min: prices[0], max: prices[prices.length - 1], median };
}
