import { isRealEstate, priceStats } from "@/lib/priceStats";
import { REGIONS } from "@/lib/regions";

// "מדד העסקים של Ownit": asking-price and financial facts over the published listings,
// grouped by category group and by region. Pure functions; the page and the self-checks use them.

/** One published listing, with only numbers the seller made public (the query nulls the rest). */
export type IndexListing = {
  price: { toString(): string } | null;
  type: string;
  category: { slug: string };
  group: { name: string; slug: string };
  city: string;
  /** Exact annual turnover, only when the seller chose to show exact numbers */
  annualRevenue: number | null;
  /** Exact monthly profit to the owner, only when public */
  monthlyProfit: number | null;
};

export type IndexRow = {
  label: string;
  slug?: string;
  /** Every listing in the row, priced or not */
  listings: number;
  /** Medians are null when fewer than MIN_SAMPLE listings carry the number */
  medianPrice: number | null;
  medianRevenue: number | null;
  /** Asking price ÷ yearly owner profit, the "how many years of profit" multiple */
  medianMultiple: number | null;
};

/** Fewer values than this and a median says more about one listing than about the market. */
export const MIN_SAMPLE = 3;

/** Median of a list, or null below MIN_SAMPLE values. */
export function median(values: number[]): number | null {
  if (values.length < MIN_SAMPLE) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Listings whose sale price is a business price: not rentals (a monthly rent) and not real estate. */
const isBusinessSale = (l: IndexListing) => l.type !== "RENT" && !isRealEstate(l);

/** One row of the index for a set of listings. */
export function indexRow(label: string, listings: IndexListing[], slug?: string): IndexRow {
  const sales = listings.filter(isBusinessSale);
  const stats = priceStats(sales);
  const multiples = sales
    .filter((l) => l.price != null && Number(l.price) > 0 && l.monthlyProfit != null && l.monthlyProfit > 0)
    .map((l) => Number(l.price) / (l.monthlyProfit! * 12));
  const multiple = median(multiples);
  return {
    label,
    slug,
    listings: listings.length,
    medianPrice: stats && stats.priced >= MIN_SAMPLE ? stats.median : null,
    medianRevenue: median(sales.flatMap((l) => (l.annualRevenue != null && l.annualRevenue > 0 ? [l.annualRevenue] : []))),
    medianMultiple: multiple == null ? null : Math.round(multiple * 10) / 10,
  };
}

/** Rows by category group, most listings first. */
export function byGroup(listings: IndexListing[]): IndexRow[] {
  const groups = new Map<string, IndexListing[]>();
  for (const l of listings) groups.set(l.group.slug, [...(groups.get(l.group.slug) ?? []), l]);
  return [...groups.values()]
    .map((rows) => indexRow(rows[0].group.name, rows, rows[0].group.slug))
    .sort((a, b) => b.listings - a.listings);
}

/** Rows by region (lib/regions), in the regions' own order; empty regions are left out. */
export function byRegion(listings: IndexListing[]): IndexRow[] {
  return REGIONS.map((r) => indexRow(r.label, listings.filter((l) => (r.cities as readonly string[]).includes(l.city))))
    .filter((row) => row.listings > 0);
}
