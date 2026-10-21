import type { MetadataRoute } from "next";
import { CRAWL_BASE_URL } from "@/lib/seo/site";
import { categoryPagePath, getListingPath } from "@/lib/seo/slugs";
import { getSitemapCategoryGroups, getSitemapListings } from "@/lib/seo/sitemapQueries";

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
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" },
];

const url = (path: string) => `${CRAWL_BASE_URL}${path}`;

/** /sitemap.xml: public pages, non-empty category pages and every public listing at its canonical URL. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [listings, groups] = await Promise.all([getSitemapListings(), getSitemapCategoryGroups()]);
  return [
    ...STATIC_PAGES.map((p) => ({ url: url(p.path), changeFrequency: p.changeFrequency, priority: p.priority })),
    ...groups.map((g) => ({ url: url(categoryPagePath(g.id)), changeFrequency: "daily" as const, priority: 0.6 })),
    ...listings.map((l) => ({
      url: url(getListingPath(l)),
      lastModified: l.updatedAt,
      changeFrequency: "weekly" as const,
      // Sold listings stay public (social proof), but rank below live ones
      priority: l.status === "SOLD" ? 0.3 : 0.8,
    })),
  ];
}
