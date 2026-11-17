import type { Crumb } from "@/lib/seo/jsonLd";
import { browsePath, cityPath } from "@/lib/seo/slugs";
import { TYPE_PAGES, typePath, typeSlugFor } from "@/lib/seo/typePages";

// A listing page's breadcrumb steps, shared by the visible breadcrumb and its BreadcrumbList
// JSON-LD so the two always match. No UI.

type CrumbListing = {
  title: string;
  city: { name: string };
  category: { slug: string; group: { name: string; slug: string } };
};

/**
 * A listing whose kind has a type page (פיצריות, מאפיות…): דף הבית › עסקים למכירה › {group} › {type} › {title},
 * so the type page gets the link and the listing sits under it. Any other listing:
 * דף הבית › עסקים למכירה › {city} › {title}, or the category group when the city has no page.
 */
export function listingCrumbs(listing: CrumbListing, listingPath: string): Crumb[] {
  const start = [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
  ];
  const end = { name: listing.title, path: listingPath };
  const group = { name: listing.category.group.name, path: browsePath({ category: listing.category.group.slug }) };
  const typeSlug = typeSlugFor(listing.category.slug);
  if (typeSlug) {
    const type = { name: TYPE_PAGES[typeSlug].linkName.replace(/ למכירה$/, ""), path: typePath(typeSlug) };
    return [...start, group, type, end];
  }
  const city = cityPath(listing.city.name);
  return [...start, city ? { name: listing.city.name, path: city } : group, end];
}
