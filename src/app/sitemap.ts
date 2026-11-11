import type { MetadataRoute } from "next";
import { PUBLISHED_GUIDES } from "@/content/guides";
import { CRAWL_BASE_URL } from "@/lib/seo/site";
import { CITY_SLUGS, browsePath, getListingPath } from "@/lib/seo/slugs";
import { getSitemapListings } from "@/lib/seo/sitemapQueries";
import { listingGroupSlugs } from "@/lib/listingTypeGroups";
import { minListingsToIndex } from "@/lib/browse";

// Rebuilt at most hourly, so new listings appear without a deploy
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

const STATIC_PAGES: { path: string; priority: number; changeFrequency: Entry["changeFrequency"] }[] = [
  { path: "/", priority: 1.0, changeFrequency: "daily" },
  { path: "/businesses", priority: 0.9, changeFrequency: "daily" },
  { path: "/add-business", priority: 0.7, changeFrequency: "monthly" },
  { path: "/calculator", priority: 0.7, changeFrequency: "monthly" },
  { path: "/dream-business", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" },
];

const url = (path: string) => `${CRAWL_BASE_URL}${path}`;

/**
 * /sitemap.xml: public pages, the category / city / category+city pages that have live
 * listings, reviewed guides, and every public listing at its canonical URL.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await getSitemapListings();

  // Browse pages exist in the sitemap only once they have enough live listings (same rule as their pages).
  // Each one's lastModified is its newest live listing's: listings come newest first, so the first wins.
  const browse = new Map<string, { lastModified: Date; count: number; min: number }>();
  const touch = (scope: { category?: string; city?: string }, at: Date) => {
    const path = browsePath(scope);
    const page = browse.get(path) ?? { lastModified: at, count: 0, min: minListingsToIndex(scope) };
    page.count += 1;
    browse.set(path, page);
  };
  for (const l of listings) {
    if (l.status !== "PUBLISHED") continue;
    const city = CITY_SLUGS[l.city.name];
    if (city) touch({ city }, l.updatedAt);
    // A listing can show on more than one category page (a franchise café: restaurants and franchise)
    for (const category of listingGroupSlugs(l)) {
      touch({ category }, l.updatedAt);
      if (city) touch({ category, city }, l.updatedAt);
    }
  }
  const browsePages = [...browse].filter(([, p]) => p.count >= p.min).sort(([a], [b]) => a.localeCompare(b));
  // The home page shows live and sold listings; /businesses the live ones
  const listingPagesModified: Record<string, Date | undefined> = {
    "/": listings[0]?.updatedAt,
    "/businesses": listings.find((l) => l.status === "PUBLISHED")?.updatedAt,
  };

  return [
    ...STATIC_PAGES.map((p) => ({
      url: url(p.path),
      // Only pages whose content is the listings have a real date; the rest stay without one
      ...(listingPagesModified[p.path] ? { lastModified: listingPagesModified[p.path] } : {}),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...browsePages.map(([path, { lastModified }]) => ({
      url: url(path),
      lastModified,
      changeFrequency: "daily" as const,
      // Category+city pages are narrower than a whole category or city
      priority: path.split("/").length > 4 ? 0.5 : 0.6,
    })),
    ...(PUBLISHED_GUIDES.length ? [{ url: url("/guides"), changeFrequency: "monthly" as const, priority: 0.6 }] : []),
    ...PUBLISHED_GUIDES.map((g) => ({ url: url(`/guides/${g.slug}`), lastModified: new Date(g.modified), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...listings.map((l) => ({
      url: url(getListingPath(l)),
      lastModified: l.updatedAt,
      changeFrequency: "weekly" as const,
      // Sold listings stay public (social proof), but rank below live ones
      priority: l.status === "SOLD" ? 0.3 : 0.8,
    })),
  ];
}
