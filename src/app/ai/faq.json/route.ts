import { FAQ_ITEMS } from "@/components/faq/faqItems";
import { CRAWL_BASE_URL } from "@/lib/seo/site";

/** /ai/faq.json: the same questions and answers as /faq (one source, faqItems), as JSON for AI engines. */
export function GET() {
  return Response.json({
    source: `${CRAWL_BASE_URL}/faq`,
    language: "he-IL",
    faq: FAQ_ITEMS.map(({ question, answer }) => ({ question, answer })),
  });
}
