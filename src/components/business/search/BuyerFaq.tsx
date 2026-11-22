import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqJsonLd } from "@/lib/seo/jsonLd";
import { BUYER_FAQ, faqAnswerText } from "@/lib/seo/buyerFaq";

/** /businesses, under the listings: "שאלות נפוצות על קניית עסק" as H2 + H3s, with matching FAQPage JSON-LD. */
export function BuyerFaq() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-12">
      <JsonLd data={faqJsonLd(BUYER_FAQ.map((f) => ({ question: f.question, answer: faqAnswerText(f.answer) })))} />
      <h2 className="mb-4 text-xl font-bold text-slate-900">שאלות נפוצות על קניית עסק</h2>
      <div className="max-w-3xl space-y-5">
        {BUYER_FAQ.map((f) => (
          <div key={f.question}>
            <h3 className="font-bold text-slate-800">{f.question}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {f.answer.map((part, i) =>
                typeof part === "string" ? (
                  part
                ) : (
                  <Link key={i} href={part.href} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                    {part.text}
                  </Link>
                ),
              )}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
