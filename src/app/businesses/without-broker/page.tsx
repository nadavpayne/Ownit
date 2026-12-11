import type { Metadata } from "next";
import { BrowseView } from "@/components/business/search/BrowseView";
import { Faq, Guide } from "@/components/business/search/TypeLanding";
import { parseSearchParams } from "@/lib/businessSearch";
import { priceSentence } from "@/lib/browse";
import { countBusinesses } from "@/lib/queries";
import { socialMetadata } from "@/lib/seo/social";
import { WITHOUT_BROKER_PAGE as PAGE, WITHOUT_BROKER_PATH as PATH } from "@/lib/seo/withoutBrokerPage";

// Listings change through the day: rebuilt at most every 5 minutes, like the home page
export const revalidate = 300;

const STATE = parseSearchParams({ broker: "direct" });

export async function generateMetadata(): Promise<Metadata> {
  const count = await countBusinesses({ direct: true });
  return {
    // The title already ends in "| Ownit"
    title: { absolute: PAGE.title },
    description: PAGE.description,
    alternates: { canonical: PATH },
    // Too few listings is thin content (the type pages' rule)
    robots: count < 2 ? { index: false, follow: true } : undefined,
    ...socialMetadata({ title: PAGE.title, description: PAGE.description, url: PATH }),
  };
}

/** Listings posted without a broker, with the buyer's guide and FAQ under them. */
export default function WithoutBrokerPage() {
  const crumbs = [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    { name: PAGE.heading, path: PATH },
  ];
  return (
    <>
      <BrowseView
        state={STATE}
        heading={PAGE.heading}
        intro={(listings) => (
          <p>
            {PAGE.introLead} {listings.length > 0 && `כרגע ${listings.length === 1 ? "מוצע עסק אחד" : `מוצעים ${listings.length} עסקים`}. `}
            {priceSentence(listings)}
          </p>
        )}
        resultsHeading={(count) => (count ? PAGE.resultsHeading(count) : undefined)}
        crumbs={crumbs}
      />
      <div className="mx-auto max-w-3xl space-y-10 px-4 pb-12">
        <Guide sections={PAGE.guide} />
        <Faq items={PAGE.faq} heading="שאלות נפוצות על עסקים למכירה ללא תיווך" />
        <footer className="space-y-2 border-t border-slate-200 pt-6 text-sm text-slate-500">
          <p className="font-semibold text-slate-700">{PAGE.author}</p>
          <p>{PAGE.disclaimer}</p>
        </footer>
      </div>
    </>
  );
}
