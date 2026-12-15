import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrowseView } from "@/components/business/search/BrowseView";
import { LandingSections } from "@/components/business/search/LandingSections";
import { getLandingContent } from "@/content/landing";
import { browseDescription, browseHeading, browseIntro, browseResultsHeading, browseTitle, minListingsToIndex, resolveBrowse } from "@/lib/browse";
import { parseSearchParams } from "@/lib/businessSearch";
import { countBusinesses } from "@/lib/queries";
import { socialMetadata } from "@/lib/seo/social";
import { browsePath } from "@/lib/seo/slugs";
import { getRelatedBrowseLinks } from "@/lib/seo/browseLinks";
import { RelatedBrowseLinks } from "@/components/business/search/RelatedBrowseLinks";
import { BrowseSeoText } from "@/components/business/search/BrowseSeoText";
import { browseSeo } from "@/lib/seo/browseSeo";
import { RestaurantTypes } from "@/components/business/search/RestaurantTypes";
import { RESTAURANTS_LEAD, RESTAURANTS_SLUG, RESTAURANTS_TYPES_LINE, restaurantsDescription } from "@/lib/seo/restaurantsPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { CityLinks } from "@/components/seo/CityLinks";

// The category / city landing pages (/businesses/category/[slug], /businesses/city/[city],
// /businesses/category/[slug]/[city]): the /businesses search preset to one group and/or city,
// with its own heading, intro, metadata and canonical URL.

type Slugs = { category?: string; city?: string };

/** The restaurants page for the whole country, which adds the "למסירה" wording and the by-type section. */
const isRestaurants = (scope: { group?: { slug: string }; city?: unknown }) => scope.group?.slug === RESTAURANTS_SLUG && !scope.city;

/** The page's scope and live listing count; 404 for unknown slugs. */
async function load(slugs: Slugs) {
  const scope = await resolveBrowse(slugs.category, slugs.city);
  if (!scope) notFound();
  const state = parseSearchParams({ category: scope.group?.id, city: scope.city?.id });
  const count = await countBusinesses({ groupId: scope.group?.id, cityId: scope.city?.id });
  return { scope, state, count, path: browsePath({ category: scope.group?.slug, city: scope.city?.slug }) };
}

export async function browseLandingMetadata(slugs: Slugs): Promise<Metadata> {
  const { scope, count, path } = await load(slugs);
  const title = browseTitle(scope);
  const seo = browseSeo({ group: scope.group, city: scope.city });
  const description = seo?.description ?? (isRestaurants(scope) ? restaurantsDescription(count) : browseDescription(scope, count));
  return {
    title,
    description,
    alternates: { canonical: path },
    // A near-empty page (reachable from the filters) is thin content: out of search results until it has
    // enough listings, though its links still count. The sitemap and related links use the same rule.
    robots: count < minListingsToIndex({ category: scope.group, city: scope.city }) ? { index: false, follow: true } : undefined,
    ...socialMetadata({ title: `${title} | Ownit`, description, url: path }),
  };
}

export async function BrowseLanding({ slugs }: { slugs: Slugs }) {
  const { scope, state } = await load(slugs);
  const related = await getRelatedBrowseLinks(scope);
  const landing = getLandingContent(slugs);
  const crumbs = [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    ...(scope.group ? [{ name: scope.group.name, path: browsePath({ category: scope.group.slug }) }] : []),
    ...(scope.city ? [{ name: scope.city.name, path: browsePath({ category: scope.group?.slug, city: scope.city.slug }) }] : []),
  ];
  return (
    <>
      <BrowseView
        state={state}
        // City pages: the H1 carries "ללא תיווך" too, the phrase searchers use (SEO audit 15.12.2026)
        heading={scope.city && !scope.group ? `${browseHeading(scope)} ללא תיווך` : browseHeading(scope)}
        intro={(listings) => (
          <>
            {isRestaurants(scope) && <p className="mb-2">{RESTAURANTS_LEAD} {RESTAURANTS_TYPES_LINE}</p>}
            <p>{browseIntro(scope, listings)}</p>
          </>
        )}
        resultsHeading={(count) => browseResultsHeading(scope, count)}
        crumbs={crumbs}
      />
      <BrowseSeoText seo={browseSeo({ group: scope.group, city: scope.city })} />
      {/* Extra sections and FAQ (with FAQPage JSON-LD) for the pages that have them in content/landing.ts */}
      {landing && <LandingSections content={landing} />}
      {scope.group && !scope.city && <RestaurantTypes groupSlug={scope.group.slug} />}
      <RelatedBrowseLinks groups={related} />
      {/* No city has enough restaurants for its own page yet, so the whole-city pages are linked instead */}
      {isRestaurants(scope) && <CityLinks />}
    </>
  );
}
