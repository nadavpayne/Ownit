import { formatPrice } from "@/lib/format";
import { listingUrl } from "@/lib/listingMeta";
import { getFeedBusinesses } from "@/lib/queries";
import { CRAWL_BASE_URL, DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/seo/site";

// Rebuilt at most hourly, like the sitemap
export const revalidate = 3600;

/** Escapes text for XML. */
const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

/** /feed.xml: RSS of the newest businesses for sale, for feed readers and AI engines that follow feeds. */
export async function GET() {
  const listings = await getFeedBusinesses();
  const items = listings.map((l) => {
    const link = listingUrl(l);
    const summary = `${l.category.name} ב${l.city.name} · ${formatPrice(l.price)} · ${l.description.slice(0, 280)}`;
    return [
      "<item>",
      `<title>${xml(l.title)}</title>`,
      `<link>${xml(link)}</link>`,
      `<guid isPermaLink="true">${xml(link)}</guid>`,
      `<pubDate>${l.createdAt.toUTCString()}</pubDate>`,
      `<category>${xml(l.category.name)}</category>`,
      `<description>${xml(summary)}</description>`,
      "</item>",
    ].join("");
  });
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0"><channel>' +
    `<title>${xml(`${SITE_NAME} – עסקים חדשים למכירה`)}</title>` +
    `<link>${CRAWL_BASE_URL}/businesses</link>` +
    `<description>${xml(DEFAULT_DESCRIPTION)}</description>` +
    "<language>he-IL</language>" +
    items.join("") +
    "</channel></rss>";
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
