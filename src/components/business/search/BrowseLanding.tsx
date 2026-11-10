import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrowseView } from "@/components/business/search/BrowseView";
import { browseDescription, browseHeading, browseIntro, browseResultsHeading, browseTitle, resolveBrowse } from "@/lib/browse";
import { parseSearchParams } from "@/lib/businessSearch";
import { countBusinesses } from "@/lib/queries";
import { socialMetadata } from "@/lib/seo/social";
import { browsePath } from "@/lib/seo/slugs";
import { getRelatedBrowseLinks } from "@/lib/seo/browseLinks";
import { RelatedBrowseLinks } from "@/components/business/search/RelatedBrowseLinks";

// The category / city landing pages (/businesses/category/[slug], /businesses/city/[city],
// /businesses/category/[slug]/[city]): the /businesses search preset to one group and/or city,
// with its own heading, intro, metadata and canonical URL.

type Slugs = { category?: string; city?: string };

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
  const description = browseDescription(scope, count);
  return {
    title,
    description,
    alternates: { canonical: path },
    // An empty page (reachable from the filters) is thin content: out of search results until it has
    // listings. The sitemap lists only pages with listings.
    robots: count === 0 ? { index: false } : undefined,
    ...socialMetadata({ title: `${title} | Ownit`, description, url: path }),
  };
}

export async function BrowseLanding({ slugs }: { slugs: Slugs }) {
  const { scope, state } = await load(slugs);
  const related = await getRelatedBrowseLinks(scope);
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
        heading={browseHeading(scope)}
        intro={(listings) => <p>{browseIntro(scope, listings)}</p>}
        resultsHeading={(count) => browseResultsHeading(scope, count)}
        crumbs={crumbs}
      />
      <RelatedBrowseLinks groups={related} />
    </>
  );
}
