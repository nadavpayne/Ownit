import type { Metadata } from "next";
import { socialMetadata } from "@/lib/seo/social";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getComparablesByGroup } from "@/lib/valuationQueries";
import { ValuationCalculator } from "@/components/calculator/ValuationCalculator";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";
import { CalculatorExplainer } from "@/components/calculator/CalculatorExplainer";
import { JsonLd } from "@/components/seo/JsonLd";
import { CALCULATOR_FAQ } from "@/content/calculator/faq";
import { faqJsonLd } from "@/lib/seo/jsonLd";

const TITLE = "מחשבון שווי עסק";
const DESCRIPTION = "כמה שווה העסק שלכם? מחשבון השווי של Ownit נותן טווח שווי תוך דקה, לפי תחום, מחזור שנתי ורווח חודשי לבעלים.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/calculator" },
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/calculator" }),
};

// Open to everyone, no account needed. An account is asked for only when a visitor
// goes on to publish their business (the last step of the /add-business wizard).
export default async function CalculatorPage() {
  const [groups, cities, comparables] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    getComparablesByGroup(),
  ]);

  return (
    <div>
      <JsonLd data={faqJsonLd(CALCULATOR_FAQ)} />
      {/* Same photo header as the home page and /businesses */}
      <div className="relative overflow-hidden py-8 text-center text-white md:py-10">
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
        <div className="relative">
          <h1 className={`mx-auto max-w-2xl px-4 text-2xl font-extrabold md:text-4xl ${HERO_TITLE_SHADOW}`}>
            כמה שווה העסק שלך?
          </h1>
          <p className={`mt-2 px-4 text-white/90 ${HERO_TITLE_SHADOW}`}>הערכת שווי מהירה וחינמית — לפי תחום, עיר, מחזור ורווח</p>
        </div>
      </div>
      <ValuationCalculator
        groups={groups.map((g) => ({ id: g.id, slug: g.slug, name: g.name }))}
        cities={cities.map((c) => ({ id: c.id, name: c.name }))}
        comparables={comparables}
      />
      <CalculatorExplainer />
    </div>
  );
}
