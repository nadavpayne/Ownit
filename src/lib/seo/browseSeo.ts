import CITY_PAGES from "../../../content/pages/city-pages.json";
import CATEGORY_PAGES from "../../../content/pages/category-pages.json";
import { renderGuideMarkdown } from "@/lib/guides/markdown";

// The SEO text, heading and meta description of each city and category page, from the SEO
// package of 12.11.2026 (content/pages/*.json), plus the guide each one links to at its end. No UI.

export type BrowseSeo = { heading: string; html: string; description: string; guide?: { path: string; label: string } };

type Page = { slug: string; meta_description: string; h2: string; body_md: string };

// The guide at the end of each page's text block (seo/internal-links.md of the package)
const NORTH_CITIES = new Set(["haifa", "yokneam-illit", "hadera"]);
const NORTH_GUIDE = { path: "/guides/businesses-for-sale-north", label: "עסקים למכירה בצפון" };
const CENTER_GUIDE = { path: "/guides/businesses-for-sale-center", label: "עסקים למכירה במרכז" };
const CATEGORY_GUIDES: Record<string, BrowseSeo["guide"]> = {
  "clothing-stores": { path: "/guides/stores-for-sale", label: "מדריך לקניית חנות" },
  "kiosk-minimarket": { path: "/guides/stores-for-sale", label: "מדריך לקניית חנות" },
  restaurants: { path: "/guides/business-handover", label: "מה זה עסק למסירה" },
};

/** A page from the JSON, with its body rendered. */
const toSeo = (page: Page, guide?: BrowseSeo["guide"]): BrowseSeo => ({
  heading: page.h2,
  html: renderGuideMarkdown(page.body_md),
  description: page.meta_description,
  guide,
});

const BY_CITY = new Map(CITY_PAGES.pages.map((p) => [p.slug, toSeo(p, NORTH_CITIES.has(p.slug) ? NORTH_GUIDE : CENTER_GUIDE)]));
const BY_CATEGORY = new Map(CATEGORY_PAGES.pages.map((p) => [p.slug, toSeo(p, CATEGORY_GUIDES[p.slug])]));

/** The text for a city page or a category page (all cities); none for category+city pages or pages not in the package. */
export function browseSeo(scope: { group?: { slug: string }; city?: { slug: string } }): BrowseSeo | undefined {
  if (scope.city && !scope.group) return BY_CITY.get(scope.city.slug);
  if (scope.group && !scope.city) return BY_CATEGORY.get(scope.group.slug);
  return undefined;
}

/** Slugs in the package, for the check against the site's own cities and categories. */
export const SEO_CITY_SLUGS = [...BY_CITY.keys()];
export const SEO_CATEGORY_SLUGS = [...BY_CATEGORY.keys()];
