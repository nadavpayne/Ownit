/**
 * Asking-price facts for a set of listings, from the ones with a public sale price:
 * "מחיר לפי פנייה" (null) and rentals (a monthly price) are left out.
 * null when none has one.
 */
export function priceStats(listings: { price: { toString(): string } | null; type: string }[]) {
  const prices = listings
    .filter((l) => l.price != null && l.type !== "RENT")
    .map((l) => Number(l.price))
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  if (prices.length === 0) return null;
  const mid = Math.floor(prices.length / 2);
  const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
  return { priced: prices.length, min: prices[0], max: prices[prices.length - 1], median };
}
