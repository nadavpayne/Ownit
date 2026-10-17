// Owner's monthly profit buckets for the search filter. Bounds are inclusive and
// don't overlap (profit is a whole number), so a listing falls in one bucket only.
export const PROFIT_RANGES: { label: string; value: string }[] = [
  { label: "עד 10,000 ₪", value: "0-10000" },
  { label: "10,000 - 20,000 ₪", value: "10001-20000" },
  { label: "20,000 - 40,000 ₪", value: "20001-40000" },
  { label: "40,000 ₪ ומעלה", value: "40001-" },
];

export function parseProfitRange(value: string | undefined): { minProfit?: number; maxProfit?: number } {
  if (!value || !PROFIT_RANGES.some((range) => range.value === value)) return {};
  const [min, max] = value.split("-");
  return {
    minProfit: min ? Number(min) : undefined,
    maxProfit: max ? Number(max) : undefined,
  };
}
