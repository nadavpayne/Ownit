import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { indexableBrowsePaths, type BrowseListing } from "@/lib/seo/browsePages";
import { CRAWL_BASE_URL, IS_PRODUCTION } from "@/lib/seo/site";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";
import { getSitemapListings } from "@/lib/seo/sitemapQueries";

/**
 * IndexNow key. Not a secret: the engines confirm the site is ours by fetching
 * https://ownit-il.com/{key}.txt (public/{key}.txt), which must contain exactly this key.
 */
export const INDEXNOW_KEY = "326d64c05599f3672e9d916d84061c8b";

const ENDPOINT = "https://api.indexnow.org/indexnow";

/** What IndexNow needs of a listing: its own URL and the browse pages it shows on. */
export type IndexNowListing = ListingPathData & BrowseListing & { category: { slug: string; group: { slug: string } } };

/** Select for an IndexNowListing. Load it before deleting a listing, so its URLs can still be sent. */
export const INDEXNOW_LISTING_SELECT = {
  id: true,
  listingNumber: true,
  type: true,
  category: { select: { slug: true, group: { select: { slug: true } } } },
  city: { select: { name: true } },
} as const;

/**
 * Tells Bing (which ChatGPT search relies on) and the other IndexNow engines right away that a
 * listing's page changed: published, edited, sold or taken down, along with the category / city
 * pages it shows on that are indexable now. Pass `deleted` (loaded before the delete) for a deleted listing.
 * Runs after the response and never throws: a failed ping only means the change is found on the next crawl.
 * Off the live site it only logs the URLs it would send (a dry run).
 */
export function notifyIndexNow(businessId: string, deleted?: IndexNowListing) {
  after(async () => {
    try {
      const listing = deleted ?? (await prisma.business.findUnique({ where: { id: businessId }, select: INDEXNOW_LISTING_SELECT }));
      if (!listing) return;
      const live = (await getSitemapListings()).filter((l) => l.status === "PUBLISHED");
      const urls = [getListingPath(listing), ...indexableBrowsePaths(listing, live)].map((path) => `${CRAWL_BASE_URL}${path}`);
      if (!IS_PRODUCTION) return console.info("IndexNow dry run (not the live site):", urls);
      await submitUrls(urls);
    } catch (error) {
      console.warn("IndexNow ping failed", error);
    }
  });
}

/** POSTs the URLs to IndexNow; logs a rejection (a 403 means the key file isn't reachable). */
async function submitUrls(urls: string[]) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(CRAWL_BASE_URL).host,
      key: INDEXNOW_KEY,
      keyLocation: `${CRAWL_BASE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    }),
  });
  if (!res.ok) console.warn("IndexNow rejected the ping", res.status, await res.text());
}
