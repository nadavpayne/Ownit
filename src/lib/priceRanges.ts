export const PRICE_RANGES: { label: string; value: string }[] = [
  { label: "0 - 100,000 ₪", value: "0-100000" },
  { label: "100,000 - 300,000 ₪", value: "100000-300000" },
  { label: "300,000 - 500,000 ₪", value: "300000-500000" },
  { label: "500,000 - 1,000,000 ₪", value: "500000-1000000" },
  { label: "1,000,000 - 1,750,000 ₪", value: "1000000-1750000" },
  { label: "1,750,000 - 2,500,000 ₪", value: "1750000-2500000" },
  { label: "2,500,000 ₪ ומעלה", value: "2500000-" },
];

/** Explicit "no price filter" choice in the search bar */
export const ANY_PRICE_RANGE = { label: "כל טווח מחירים", value: "any" };

export function parsePriceRange(
  value: string | undefined
): { minPrice?: number; maxPrice?: number } {
  if (!value || value === ANY_PRICE_RANGE.value) return {};
  const [min, max] = value.split("-");
  return {
    minPrice: min ? Number(min) : undefined,
    maxPrice: max ? Number(max) : undefined,
  };
}
