import { groupSlugsForType } from "@/lib/listingTypeGroups";

// The one rule for "this listing fits this dream business" (saved search), used by the
// alert emails on approval and by /admin/dream. An empty field in the search means "any".

export type DreamCriteria = {
  cityId: string | null;
  categoryId: string | null;
  groupId: string | null;
  /** Slug of the search's category group, for groups a listing type also belongs to (lib/listingTypeGroups) */
  groupSlug: string | null;
  type: string | null;
  minPrice: number | null;
  maxPrice: number | null;
};

export type MatchableListing = {
  cityId: string;
  categoryId: string;
  groupId: string;
  type: string;
  /** null = "מחיר לפי פנייה" */
  price: number | null;
};

/** True when the listing fits every field the buyer filled in. */
export function listingMatchesDream(search: DreamCriteria, listing: MatchableListing): boolean {
  if (search.cityId && search.cityId !== listing.cityId) return false;
  if (search.categoryId && search.categoryId !== listing.categoryId) return false;
  if (search.groupId && search.groupId !== listing.groupId && !(search.groupSlug && groupSlugsForType(listing.type).includes(search.groupSlug))) {
    return false;
  }
  if (search.type && search.type !== listing.type) return false;
  // A listing without a public price only fits a search with no price range
  if (listing.price == null) return search.minPrice == null && search.maxPrice == null;
  if (search.minPrice != null && listing.price < search.minPrice) return false;
  if (search.maxPrice != null && listing.price > search.maxPrice) return false;
  return true;
}
