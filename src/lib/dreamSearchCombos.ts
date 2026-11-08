// The dream-business form lets a buyer pick several fields, deal types and price ranges, but a
// saved search holds one of each. So the choice becomes one saved search per field × deal type,
// and the price ranges merge into one span from the lowest picked to the highest.

export type DreamChoice = { cityId: string; groupIds: string[]; types: string[]; priceRanges: string[] };
export type DreamSearch = { cityId: string; groupId: string; type: string; priceRange: string };

/** The picked price ranges as one "min-max" span ("" when none is picked, "min-" when one has no top). */
export function mergePriceRanges(values: string[]): string {
  // Any "min-max" span counts, not only the PRICE_RANGES presets: the quiz saves its own ("-250000")
  const ranges = values.filter((v) => /^\d*-\d*$/.test(v) && v !== "-").map((v) => v.split("-"));
  if (ranges.length === 0) return "";
  // A range without a floor keeps the span without one, as the quiz's "-250000" means
  const min = ranges.some(([lo]) => !lo) ? "" : String(Math.min(...ranges.map(([lo]) => Number(lo))));
  const max = ranges.some(([, hi]) => !hi) ? "" : String(Math.max(...ranges.map(([, hi]) => Number(hi))));
  return `${min}-${max}`;
}

/** One saved search per picked field × deal type ("" stands for "all" when nothing is picked). */
export function toDreamSearches(choice: DreamChoice): DreamSearch[] {
  const groups = choice.groupIds.length ? choice.groupIds : [""];
  const types = choice.types.length ? choice.types : [""];
  const priceRange = mergePriceRanges(choice.priceRanges);
  return groups.flatMap((groupId) => types.map((type) => ({ cityId: choice.cityId, groupId, type, priceRange })));
}
