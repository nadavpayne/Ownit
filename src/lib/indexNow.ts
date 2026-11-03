import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { CRAWL_BASE_URL, IS_PRODUCTION } from "@/lib/seo/site";
import { getListingPath } from "@/lib/seo/slugs";

/**
 * IndexNow key. Not a secret: the engines confirm the site is ours by fetching
 * https://ownit-il.com/{key}.txt (public/{key}.txt), which must contain exactly this key.
 */
export const INDEXNOW_KEY = "326d64c05599f3672e9d916d84061c8b";

const ENDPOINT = "https://api.indexnow.org/indexnow";

/**
 * Tells Bing (which ChatGPT search relies on) and the other IndexNow engines right away that a
 * listing's page changed: published, edited, sold or taken down, instead of waiting for a crawl.
 * Live site only, after the response. A failed ping only means the change is found on the next crawl.
 */
export function notifyIndexNow(businessId: string) {
  if (!IS_PRODUCTION) return;
  after(async () => {
    const listing = await prisma.business.findUnique({
      where: { id: businessId },
      select: { id: true, listingNumber: true, category: { select: { slug: true } }, city: { select: { name: true } } },
    });
    // Deleted: its page is gone, which the next crawl picks up
    if (!listing) return;
    await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(CRAWL_BASE_URL).host,
        key: INDEXNOW_KEY,
        keyLocation: `${CRAWL_BASE_URL}/${INDEXNOW_KEY}.txt`,
        urlList: [`${CRAWL_BASE_URL}${getListingPath(listing)}`],
      }),
    }).catch((error) => console.warn("IndexNow ping failed", error));
  });
}
