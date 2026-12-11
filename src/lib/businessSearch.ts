// The /businesses search, as it lives in the URL. Shared by the server page, the
// client search controls and the live-count action, so all three read and write
// the same query string.
//
// Params: q, region, city, category (a category group), price, profit, sort.
// Older links still work: cityId → city, groupId → category, priceRange → price.
// categoryId (a single category) and type are only reachable from old links; they
// stay applied and show as chips until removed.
import type { BusinessSearchFilters } from "@/lib/queries";
import { PRICE_RANGES, parsePriceRange } from "@/lib/priceRanges";
import { PROFIT_RANGES, parseProfitRange } from "@/lib/profitRanges";
import { isRegionValue, type RegionValue } from "@/lib/regions";
import { browsePath } from "@/lib/seo/slugs";

export const SORT_OPTIONS = [
  { value: "newest", label: "חדש ביותר", short: "חדש ביותר" },
  { value: "price_asc", label: "מחיר: מהנמוך לגבוה", short: "מחיר: נמוך לגבוה" },
  { value: "price_desc", label: "מחיר: מהגבוה לנמוך", short: "מחיר: גבוה לנמוך" },
  { value: "profit_desc", label: "רווח חודשי: מהגבוה לנמוך", short: "רווח: גבוה לנמוך" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

const BUSINESS_TYPES = ["SALE", "PARTNERSHIP", "FRANCHISE", "RENT"] as const;
type BusinessTypeValue = (typeof BUSINESS_TYPES)[number];

/** Every part of a search. An empty string means "not set". */
export type SearchState = {
  q: string;
  region: RegionValue | "";
  city: string;
  category: string;
  price: string;
  profit: string;
  sort: SortValue;
  categoryId: string;
  type: BusinessTypeValue | "";
  /** "direct": only listings posted without a broker (/businesses/without-broker) */
  broker: "direct" | "";
};

const MAX_QUERY_LENGTH = 100;

/** Marks a single category in the "category" param: "c:<category id>" (see SINGLE_CATEGORY_OPTIONS). */
export const SINGLE_CATEGORY_PREFIX = "c:";

/** Categories the home search's "תחום" also lists on their own, under their group, with the label shown. */
export const SINGLE_CATEGORY_OPTIONS: Record<string, string> = { cafe: "בתי קפה" };

type RawParams = Record<string, string | string[] | undefined>;

function first(params: RawParams, ...names: string[]): string {
  for (const name of names) {
    const value = params[name];
    const text = (Array.isArray(value) ? value[0] : value)?.trim();
    if (text) return text;
  }
  return "";
}

/** Reads a search from URL params, dropping anything that isn't a valid value. */
export function parseSearchParams(params: RawParams): SearchState {
  const region = first(params, "region");
  const city = first(params, "city", "cityId");
  const price = first(params, "price", "priceRange");
  const profit = first(params, "profit");
  const sort = first(params, "sort");
  const type = first(params, "type");
  // The home search's "תחום" sends a group id, or "c:<category id>" for a category listed on its own (בתי קפה)
  const rawCategory = first(params, "category", "groupId");
  const single = rawCategory.startsWith(SINGLE_CATEGORY_PREFIX) ? rawCategory.slice(SINGLE_CATEGORY_PREFIX.length) : "";

  return {
    q: first(params, "q").slice(0, MAX_QUERY_LENGTH),
    // One location at a time: a city wins over a region
    region: !city && isRegionValue(region) ? region : "",
    city,
    category: single ? "" : rawCategory,
    price: PRICE_RANGES.some((r) => r.value === price) ? price : "",
    profit: PROFIT_RANGES.some((r) => r.value === profit) ? profit : "",
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortValue) : "newest",
    categoryId: single || first(params, "categoryId"),
    type: (BUSINESS_TYPES as readonly string[]).includes(type) ? (type as BusinessTypeValue) : "",
    broker: first(params, "broker") === "direct" ? "direct" : "",
  };
}

/** The canonical query string for a search ("" when nothing is set), new param names only. */
export function toQueryString(state: SearchState): string {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.region) params.set("region", state.region);
  if (state.city) params.set("city", state.city);
  if (state.category) params.set("category", state.category);
  if (state.categoryId) params.set("categoryId", state.categoryId);
  if (state.type) params.set("type", state.type);
  if (state.price) params.set("price", state.price);
  if (state.profit) params.set("profit", state.profit);
  if (state.broker) params.set("broker", state.broker);
  if (state.sort !== "newest") params.set("sort", state.sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** id → English slug, for category groups and cities */
export type SlugLookup = Record<string, string>;

/**
 * Where a search lives: the clean category / city page when that's all it filters on,
 * otherwise /businesses with the query string. Both forms show the same results.
 */
export function searchPath(state: SearchState, groupSlugs: SlugLookup, citySlugs: SlugLookup): string {
  const category = state.category ? groupSlugs[state.category] : undefined;
  const city = state.city ? citySlugs[state.city] : undefined;
  const browseOnly =
    !state.q && !state.region && !state.price && !state.profit && !state.categoryId && !state.type && !state.broker && state.sort === "newest";
  const slugsKnown = (!state.category || category) && (!state.city || city);
  if (browseOnly && slugsKnown) return browsePath({ category, city });
  return `/businesses${toQueryString(state)}`;
}

export function toParamsRecord(state: SearchState): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(toQueryString(state)));
}

/** What the database query needs */
export function toBusinessFilters(state: SearchState): BusinessSearchFilters {
  return {
    q: state.q || undefined,
    region: state.region || undefined,
    cityId: state.city || undefined,
    groupId: state.category || undefined,
    categoryId: state.categoryId || undefined,
    type: state.type || undefined,
    direct: state.broker === "direct" || undefined,
    ...parsePriceRange(state.price || undefined),
    ...parseProfitRange(state.profit || undefined),
    sort: state.sort,
  };
}

/** The filters only — the text query and the sort order are kept */
export function clearFilters(state: SearchState): SearchState {
  return { ...state, region: "", city: "", category: "", categoryId: "", type: "", price: "", profit: "", broker: "" };
}

export function countActiveFilters(state: SearchState): number {
  return [state.region || state.city, state.category, state.categoryId, state.type, state.price, state.profit, state.broker].filter(Boolean)
    .length;
}

function shortAmount(value: number): string {
  if (value >= 1_000_000) return `${Number((value / 1_000_000).toFixed(2))} מיליון`;
  // Profit buckets start at e.g. 10,001 — shown as "10 אלף"
  return `${Math.floor(value / 1000)} אלף`;
}

/** Compact label for a "min-max" range chip: "עד 100 אלף ₪", "300–500 אלף ₪", "2.5 מיליון ₪ ומעלה" */
export function rangeChipLabel(value: string): string {
  const [minText, maxText] = value.split("-");
  const min = Number(minText) || 0;
  const max = maxText ? Number(maxText) : undefined;
  if (max === undefined) return `${shortAmount(min)} ₪ ומעלה`;
  if (min === 0) return `עד ${shortAmount(max)} ₪`;
  const [minLabel, maxLabel] = [shortAmount(min), shortAmount(max)];
  // "300–500 אלף" rather than "300 אלף–500 אלף" when both share the unit
  const [minNumber, minUnit] = minLabel.split(" ");
  const [, maxUnit] = maxLabel.split(" ");
  return minUnit === maxUnit ? `${minNumber}–${maxLabel} ₪` : `${minLabel}–${maxLabel} ₪`;
}
