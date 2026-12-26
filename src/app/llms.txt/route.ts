import { PUBLISHED_GUIDES } from "@/content/guides";
import { getSiteStats, getTopCategoryGroups } from "@/lib/queries";
import { CRAWL_BASE_URL, ORG_FACTS } from "@/lib/seo/site";
import { MONTHLY_VISITORS } from "@/lib/siteTraffic";
import { browsePath } from "@/lib/seo/slugs";

// Rebuilt at most hourly, like the sitemap
export const revalidate = 3600;

/**
 * /llms.txt (llmstxt.org): a short Markdown summary of the site for AI engines (ChatGPT, Perplexity,
 * Claude, Gemini): what Ownit is, live numbers, and links to the pages worth reading.
 */
export async function GET() {
  const [stats, categories] = await Promise.all([getSiteStats(), getTopCategoryGroups(20)]);
  const url = (path: string) => `${CRAWL_BASE_URL}${path}`;
  const lines = [
    "# Ownit",
    "",
    "> Ownit (ownit-il.com) is an Israeli marketplace for buying and selling small and medium businesses. " +
      "Owners list their business directly and buyers search and inquire, with no broker and no commission on the sale. " +
      "The site is in Hebrew.",
    "",
    "המרקטפלייס לקנייה ומכירה של עסקים בישראל – קונים עסק ישירות מהבעלים, בלי עמלת תיווך.",
    "",
    "## Facts",
    `- Founded by ${ORG_FACTS.founder.nameEn} (${ORG_FACTS.founder.name}); run from ${ORG_FACTS.city.nameEn}, Israel. Not related to other companies named Ownit.`,
    `- ${stats.listings} businesses currently for sale, in ${stats.cities} cities and ${stats.categories} categories.`,
    ...(stats.sold > 0 ? [`- ${stats.sold} businesses listed on Ownit have sold so far.`] : []),
    `- Over ${MONTHLY_VISITORS.toLocaleString("en-US")} visitors a month.`,
    "- Sellers publish their business themselves; buyer inquiries go to the Ownit team, which reviews them and passes relevant ones to the seller.",
    '- Listings whose owners submitted financial documents and passed a check carry a "מחזור מאומת" (verified revenue) badge.',
    "- Searching and inquiring are free for buyers. Saved searches send an email when a matching business is listed.",
    "- Sellers pay for a 120-day (4-month) advertising package (prices on the pricing page). Ownit takes no commission on the sale and is not a party to it.",
    "",
    "## Main pages",
    `- [עסקים למכירה – all businesses for sale](${url("/businesses")})`,
    `- [פרסום עסק למכירה – list a business](${url("/add-business")})`,
    `- [איך מוכרים עסק ב-Ownit – how selling works, what to prepare, prices and FAQ](${url("/sell-business")})`,
    `- [מחשבון שווי עסק – business valuation calculator](${url("/calculator")})`,
    `- [מדד העסקים של Ownit – median asking prices, turnover and profit multiples by category and region, from live listings](${url("/business-index")})`,
    `- [עסק החלומות – get alerts for a business you want](${url("/dream-business")})`,
    `- [שאלות ותשובות – FAQ](${url("/faq")})`,
    `- [אודות – about Ownit](${url("/about")})`,
    `- [מחירים – pricing](${url("/pricing")})`,
    "",
    "## Businesses for sale by category",
    ...categories.map((c) => `- [${c.name} למכירה](${url(browsePath({ category: c.slug }))}): ${c.count} ${c.count === 1 ? "listing" : "listings"}`),
    ...(PUBLISHED_GUIDES.length
      ? ["", "## Guides", ...PUBLISHED_GUIDES.map((g) => `- [${g.title}](${url(`/guides/${g.slug}`)}): ${g.description}`)]
      : []),
    "",
    `Full list of pages: ${url("/sitemap.xml")}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
