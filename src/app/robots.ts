import type { MetadataRoute } from "next";
import { CRAWL_BASE_URL, IS_PRODUCTION } from "@/lib/seo/site";

// Signed-in, back-office and auth pages: nothing there is useful in search results.
// /login and /register stay crawlable on purpose: they carry noindex, which Google can only
// see if it may fetch them (blocked, /login kept showing for brand searches).
const PRIVATE_PATHS = [
  "/admin",
  "/api/",
  "/account",
  "/favorites",
  "/my-businesses",
  "/join",
  "/group",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/complete-signup",
];

/** /robots.txt: crawl rules on the live site; everywhere else (previews, local) block everything. */
export default function robots(): MetadataRoute.Robots {
  if (!IS_PRODUCTION) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: `${CRAWL_BASE_URL}/sitemap.xml`,
    host: CRAWL_BASE_URL,
  };
}
