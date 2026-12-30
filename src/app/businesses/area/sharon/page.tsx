import type { Metadata } from "next";
import { BrowseView } from "@/components/business/search/BrowseView";
import { LandingSections } from "@/components/business/search/LandingSections";
import { RelatedBrowseLinks } from "@/components/business/search/RelatedBrowseLinks";
import { parseSearchParams } from "@/lib/businessSearch";
import { priceSentence } from "@/lib/browse";
import { countBusinesses } from "@/lib/queries";
import { getSharonCityLinks } from "@/lib/seo/browseLinks";
import { SHARON_MIN_LISTINGS, SHARON_PAGE as PAGE, SHARON_PATH as PATH, SHARON_QUERY } from "@/lib/seo/sharonPage";
import { socialMetadata } from "@/lib/seo/social";

// Listings change through the day: rebuilt at most every 5 minutes, like the home page
export const revalidate = 300;

const STATE = parseSearchParams({ q: SHARON_QUERY });

export async function generateMetadata(): Promise<Metadata> {
  const count = await countBusinesses({ q: SHARON_QUERY });
  return {
    title: PAGE.title,
    description: PAGE.description,
    alternates: { canonical: PATH },
    // Too few listings is thin content (the city pages' rule)
    robots: count < SHARON_MIN_LISTINGS ? { index: false, follow: true } : undefined,
    ...socialMetadata({ title: `${PAGE.title} | Ownit`, description: PAGE.description, url: PATH }),
  };
}

/** The live listings of every Sharon city, with a short buyer's guide and FAQ under them. */
export default async function SharonPage() {
  const cities = await getSharonCityLinks();
  const crumbs = [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    { name: "השרון", path: PATH },
  ];
  return (
    <>
      <BrowseView
        state={STATE}
        heading={PAGE.heading}
        intro={(listings) => (
          <p>
            {PAGE.introLead} {priceSentence(listings)}
          </p>
        )}
        resultsHeading={(count) => (count ? PAGE.resultsHeading(count) : undefined)}
        crumbs={crumbs}
      />
      <LandingSections content={PAGE.content} />
      <RelatedBrowseLinks groups={cities.length ? [{ title: "עסקים למכירה לפי עיר בשרון", links: cities }] : []} />
    </>
  );
}
