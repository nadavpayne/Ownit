import { LEGAL_DETAILS } from "@/content/legal/config";

// Site-wide SEO constants. Canonical, Open Graph, sitemap and JSON-LD URLs are built
// from SITE_URL: always the real domain on the live site, NEXT_PUBLIC_SITE_URL elsewhere
// (localhost in dev).

const PRODUCTION_URL = "https://ownit-il.com";

/** The live site, not localhost (APP_ENV: .env.production at build, wrangler vars at runtime). */
export const IS_PRODUCTION = process.env.APP_ENV === "production";

// Production ignores NEXT_PUBLIC_SITE_URL, so a wrong value can't put another host in share cards or canonicals
export const SITE_URL = IS_PRODUCTION
  ? PRODUCTION_URL
  : (process.env.NEXT_PUBLIC_SITE_URL || PRODUCTION_URL).replace(/\/$/, "");
export const SITE_NAME = "Ownit";
export const DEFAULT_TITLE = "Ownit – קנייה ומכירה של עסקים בישראל ללא תיווך";
export const DEFAULT_DESCRIPTION =
  "המרקטפלייס לקנייה ומכירה של עסקים בישראל – קונים עסק ישירות מהבעלים, בלי עמלת תיווך.";
/** Shown on share cards (Facebook, WhatsApp) when a page has no description of its own. */
export const DEFAULT_SHARE_DESCRIPTION = "קונים עסק ישירות מהבעלים – בלי עמלת תיווך. מסעדות, קיוסקים, חנויות, זכיינות ועוד.";

/** Absolute site URL for a site-relative path ("/faq" → "https://ownit-il.com/faq"). Absolute URLs pass through. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/** Base URL for robots.txt and the sitemap: the same as SITE_URL. */
export const CRAWL_BASE_URL = SITE_URL;

/**
 * Public contact channels, shown in the footer and in the Organization structured data.
 * Email and phone are the ones already published on the legal pages (content/legal/config).
 * An empty value is simply left out everywhere.
 */
/**
 * Who runs Ownit and where: shown on /about and in llms.txt, and in the Organization structured
 * data, so search and AI engines can tell this Ownit from the others with the same name.
 */
export const ORG_FACTS = {
  founder: { name: "נדב פיין", nameEn: "Nadav Payne" },
  city: { name: "פתח תקווה", nameEn: "Petah Tikva" },
} as const;

/** Ownit's Wikidata item: tells search and AI engines which "Ownit" this site is (a Swedish ISP shares the name). */
export const WIKIDATA_URL = "https://www.wikidata.org/wiki/Q142046351";

export const CONTACT = {
  /** e.g. "https://www.instagram.com/<handle>" */
  instagramUrl: "https://www.instagram.com/ownit.il/",
  /** An empty URL leaves the footer icon unlinked and drops it from sameAs */
  facebookUrl: "https://www.facebook.com/profile.php?id=61578790653549",
  /** Ownit's own Facebook group. The site links to it through /group (lib/facebookGroup), which counts the clicks */
  facebookGroupUrl: "https://www.facebook.com/groups/1649346480271164",
  linkedinUrl: "https://www.linkedin.com/company/ownit-il/",
  email: LEGAL_DETAILS.privacyEmail,
};
