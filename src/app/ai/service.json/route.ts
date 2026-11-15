import { PRICING_PLANS } from "@/lib/pricing";
import { CRAWL_BASE_URL } from "@/lib/seo/site";

/** /ai/service.json: what Ownit offers buyers and sellers, with prices from lib/pricing, as JSON for AI engines. */
export function GET() {
  const url = (path: string) => `${CRAWL_BASE_URL}${path}`;
  return Response.json({
    service: "Marketplace for buying and selling businesses in Israel, with no broker and no commission on the sale",
    language: "he-IL",
    area_served: "Israel",
    for_buyers: [
      { name: "חיפוש עסקים למכירה", url: url("/businesses"), price: "free" },
      { name: "פנייה למוכר", description: "Inquiries go to the Ownit team, which passes relevant ones to the seller", price: "free" },
      { name: "עסק החלומות – התראה במייל על עסק מתאים", url: url("/dream-business"), price: "free" },
      { name: "מחשבון שווי עסק", url: url("/calculator"), price: "free" },
    ],
    for_sellers: {
      name: "פרסום עסק למכירה",
      url: url("/add-business"),
      commission_on_sale: "none",
      packages: PRICING_PLANS.map((p) => ({
        name: p.name,
        price_ils: p.price,
        includes_vat: true,
        duration_days: p.durationDays,
        benefits: p.benefits,
      })),
      pricing_page: url("/pricing"),
    },
  });
}
