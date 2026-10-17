"use server";

import { countBusinesses } from "@/lib/queries";
import { parseSearchParams, toBusinessFilters } from "@/lib/businessSearch";

/** Live "הצגת N עסקים" count in the filter sheet, for filters not applied yet. */
export async function countSearchResults(params: Record<string, string>): Promise<number> {
  // Untrusted input: keep string values only, then validate like the URL
  const clean = Object.fromEntries(
    Object.entries(params ?? {}).filter(([, value]) => typeof value === "string")
  ) as Record<string, string>;
  return countBusinesses(toBusinessFilters(parseSearchParams(clean)));
}
