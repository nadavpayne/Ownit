import { getBrowseData, minListingsToIndex, searchName } from "@/lib/browse";
import { getSitemapListings } from "@/lib/seo/sitemapQueries";
import { listingGroupSlugs } from "@/lib/listingTypeGroups";
import { SHARON_CITIES, SHARON_MIN_LISTINGS, SHARON_PATH } from "@/lib/seo/sharonPage";
import { browsePath, CITY_SLUGS } from "@/lib/seo/slugs";

// Internal links between the category / city landing pages, so each one links to its live
// neighbours ("מסעדנות בנתניה", "עסקים למכירה בחיפה"). Only pages with enough listings to be indexed
// are linked, the same rule the sitemap uses. No UI.

export type BrowseLink = { name: string; path: string; count: number };
export type BrowseLinkGroup = { title: string; links: BrowseLink[] };

type Scope = { group?: { slug: string; name: string }; city?: { slug: string; name: string } };

/** Adds one listing to a name → link tally. */
function tally(map: Map<string, BrowseLink>, name: string, path: string) {
  const link = map.get(path) ?? { name, path, count: 0 };
  link.count += 1;
  map.set(path, link);
}

/** Pages with at least `min` listings, most listings first, at most `max`. */
const top = (map: Map<string, BrowseLink>, min: number, max = 12) =>
  [...map.values()].filter((l) => l.count >= min).sort((a, b) => b.count - a.count).slice(0, max);

/**
 * Every city page with enough live listings to be indexed, most listings first, for the "עסקים למכירה לפי עיר"
 * section on /businesses and the home page. Same data and rule as the sitemap's city pages.
 */
export async function getCityLinks(): Promise<BrowseLink[]> {
  const cities = new Map<string, BrowseLink>();
  for (const l of await getSitemapListings()) {
    const c = CITY_SLUGS[l.city.name];
    if (l.status === "PUBLISHED" && c) tally(cities, l.city.name, browsePath({ city: c }));
  }
  return top(cities, minListingsToIndex({ city: true }), Infinity);
}

/** The Sharon's own city pages, for the area page. */
export async function getSharonCityLinks(): Promise<BrowseLink[]> {
  return (await getCityLinks()).filter((c) => SHARON_CITIES.includes(c.name));
}

/** The link groups shown under a category / city page's results. */
export async function getRelatedBrowseLinks({ group, city }: Scope): Promise<BrowseLinkGroup[]> {
  const [listings, { groups }] = await Promise.all([getSitemapListings(), getBrowseData()]);
  const groupName = Object.fromEntries(groups.map((g) => [g.slug, searchName(g)]));
  const area = new Map<string, BrowseLink>(); // the area page, on the pages of its cities
  const inCity = new Map<string, BrowseLink>(); // categories in this city
  const cities = new Map<string, BrowseLink>(); // other cities (in this category, if any)
  const categories = new Map<string, BrowseLink>(); // other categories (on a category page)

  for (const l of listings) {
    if (l.status !== "PUBLISHED") continue;
    const gs = listingGroupSlugs(l); // a franchise café is on the restaurants and the franchise pages
    const c = CITY_SLUGS[l.city.name];
    if (city && !group && SHARON_CITIES.includes(city.name) && SHARON_CITIES.includes(l.city.name)) {
      tally(area, "עסקים למכירה בשרון", SHARON_PATH);
    }
    for (const g of gs) {
      if (city && c === city.slug && g !== group?.slug) {
        tally(inCity, `${groupName[g]} ב${city.name}`, browsePath({ category: g, city: c }));
      }
      if (group && !city && g !== group.slug) tally(categories, groupName[g], browsePath({ category: g }));
    }
    if (c && c !== city?.slug && (!group || gs.includes(group.slug))) {
      tally(cities, l.city.name, browsePath({ category: group?.slug, city: c }));
    }
  }

  const what = group ? searchName(group) : "עסקים";
  return [
    city && { title: `תחומים נוספים ב${city.name}`, links: top(inCity, minListingsToIndex({ category: true, city: true })) },
    { title: "עסקים באזור", links: top(area, SHARON_MIN_LISTINGS) },
    { title: `${what} למכירה בערים נוספות`, links: top(cities, minListingsToIndex({ category: group, city: true })) },
    group && !city && { title: "תחומים נוספים", links: top(categories, minListingsToIndex({ category: true })) },
  ].filter((g): g is BrowseLinkGroup => !!g && g.links.length > 0);
}
