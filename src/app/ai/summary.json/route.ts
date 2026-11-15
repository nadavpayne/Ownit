import { getSiteStats } from "@/lib/queries";
import { CONTACT, CRAWL_BASE_URL, DEFAULT_DESCRIPTION, ORG_FACTS, SITE_NAME, WIKIDATA_URL } from "@/lib/seo/site";

// Rebuilt at most hourly, like llms.txt
export const revalidate = 3600;

/** /ai/summary.json: who Ownit is and its live numbers, as JSON for AI engines (llms.txt has the same in Markdown). */
export async function GET() {
  const stats = await getSiteStats();
  return Response.json({
    name: SITE_NAME,
    url: CRAWL_BASE_URL,
    language: "he-IL",
    description: DEFAULT_DESCRIPTION,
    summary_en:
      "Israeli marketplace for buying and selling small and medium businesses. Owners list directly and buyers inquire, with no broker and no commission on the sale.",
    founder: ORG_FACTS.founder.nameEn,
    location: `${ORG_FACTS.city.nameEn}, Israel`,
    stats: { businesses_for_sale: stats.listings, cities: stats.cities, categories: stats.categories, sold: stats.sold },
    same_as: [WIKIDATA_URL, CONTACT.linkedinUrl, CONTACT.instagramUrl, CONTACT.facebookUrl].filter(Boolean),
    more: { llms_txt: `${CRAWL_BASE_URL}/llms.txt`, faq: `${CRAWL_BASE_URL}/ai/faq.json`, service: `${CRAWL_BASE_URL}/ai/service.json` },
  });
}
