import type { MetadataRoute } from "next";
import { PUBLISHED_GUIDES } from "@/content/guides";
import { CRAWL_BASE_URL } from "@/lib/seo/site";
import { getListingPath } from "@/lib/seo/slugs";
import { getSitemapListings } from "@/lib/seo/sitemapQueries";
import { listingBrowsePages } from "@/lib/seo/browsePages";

// Rebuilt at most hourly, so new listings appear without a deploy
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

const STATIC_PAGES: { path: string; priority: number; changeFrequency: Entry["changeFrequency"] }[] = [
  { path: "/", priority: 1.0, changeFrequency: "daily" },
  { path: "/businesses", priority: 0.9, changeFrequency: "daily" },
  { path: "/businesses/without-broker", priority: 0.7, changeFrequency: "daily" },
  // Not /add-business: signed-out visitors, crawlers included, are redirected from it to /register (noindex)
  { path: "/sell-business", priority: 0.7, changeFrequency: "monthly" },
  { path: "/calculator", priority: 0.7, changeFrequency: "monthly" },
  { path: "/business-index", priority: 0.7, changeFrequency: "daily" },
  { path: "/dream-business", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/pricing", priority: 0.6, changeFrequency: "monthly" },
  { path: "/refund-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" },
];

const url = (path: string) => `${CRAWL_BASE_URL}${path}`;

/**
 * /sitemap.xml: public pages, the category / city / category+city / type (פיצריות…) pages that have live
 * listings, reviewed guides, and every public listing at its canonical URL.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await getSitemapListings();

  // Browse pages exist in the sitemap only once they have enough live listings (same rule as their pages).
  // Each one's lastModified is its newest live listing's: listings come newest first, so the first wins.
  const browse = new Map<string, { lastModified: Date; count: number; min: number }>();
  for (const l of listings) {
    if (l.status !== "PUBLISHED") continue;
    for (const { path, min } of listingBrowsePages(l)) {
      const page = browse.get(path) ?? { lastModified: l.updatedAt, count: 0, min };
      page.count += 1;
      browse.set(path, page);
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
