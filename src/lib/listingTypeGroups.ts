// Listing types that also exist as a category group. A franchise café has the category
// "בית קפה" (group מסעדנות) and the type FRANCHISE, and someone who picks the "זכיינות"
// group expects to see it. So a group matches a listing by its category's group or by
// the listing's type, wherever groups are matched (the /businesses search, saved-search
// alerts). Add an entry here if another type gets a group of its own.

type ListingType = "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT";

/** Listing type → the slug of the category group it belongs to as well. */
const TYPE_GROUP_SLUGS: Partial<Record<ListingType, string>> = {
  FRANCHISE: "franchise",
};

/** The listing types that also count as being in the group with this slug. */
export function typesForGroupSlug(slug: string): ListingType[] {
  return (Object.keys(TYPE_GROUP_SLUGS) as ListingType[]).filter((type) => TYPE_GROUP_SLUGS[type] === slug);
}

/** Every group page a listing shows on: its category's group, plus any its type adds (a franchise café → restaurants, franchise). */
export function listingGroupSlugs(listing: { type: string; category: { group: { slug: string } } }): string[] {
  return [listing.category.group.slug, ...groupSlugsForType(listing.type)];
}

/** The group slugs a listing of this type also belongs to (beyond its category's group). */
export function groupSlugsForType(type: string): string[] {
  const slug = TYPE_GROUP_SLUGS[type as ListingType];
  return slug ? [slug] : [];
}
