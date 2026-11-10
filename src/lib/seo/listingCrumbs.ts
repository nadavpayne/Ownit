import type { Crumb } from "@/lib/seo/jsonLd";
import { browsePath, cityPath } from "@/lib/seo/slugs";

// A listing page's breadcrumb steps, shared by the visible breadcrumb and its BreadcrumbList
// JSON-LD so the two always match. No UI.

type CrumbListing = {
  title: string;
  city: { name: string };
  category: { group: { name: string; slug: string } };
};

/**
 * דף הבית › עסקים למכירה › {city} › {listing title}, linking the listing to its city page.
 * A city without a city page falls back to the category group in that slot.
 */
export function listingCrumbs(listing: CrumbListing, listingPath: string): Crumb[] {
  const city = cityPath(listing.city.name);
  const middle = city
    ? { name: listing.city.name, path: city }
    : { name: listing.category.group.name, path: browsePath({ category: listing.category.group.slug }) };
  return [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    middle,
    { name: listing.title, path: listingPath },
  ];
}
