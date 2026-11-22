import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { BusinessCard } from "@/components/business/BusinessCard";
import { TierCard } from "@/components/business/TierCard";
import { AlertPromptCard } from "@/components/business/search/AlertPromptCard";
import { activeTier } from "@/lib/listingTiers";
import { getDescriptionSnippets } from "@/lib/tierCardQueries";
import { BusinessSearch } from "@/components/business/search/BusinessSearch";
import { JsonLd } from "@/components/seo/JsonLd";
import { getBrowseData } from "@/lib/browse";
import { searchBusinesses } from "@/lib/queries";
import { toBusinessFilters, type SearchState } from "@/lib/businessSearch";
import { browseJsonLd, type Crumb } from "@/lib/seo/jsonLd";
import { getListingPath } from "@/lib/seo/slugs";
import { typePathFor } from "@/lib/seo/typePages";

const ALERT_PROMPT_AFTER = 9;

/**
 * What "שמירת חיפוש" can store, or null when it can't store this search as-is.
 * Saved searches have no text, region or profit fields yet, and saving a search
 * that uses them would silently widen it — so it's offered only without them.
 */
function savableFilters(state: SearchState) {
  const hasSavable = !!(state.city || state.category || state.categoryId || state.type || state.price);
  // A saved search holds one category, not a type page's several
  if (!hasSavable || state.q || state.region || state.profit || state.categoryId.includes(",")) return null;
  return {
    cityId: state.city || undefined,
    groupId: state.category || undefined,
    categoryId: state.categoryId || undefined,
    type: state.type || undefined,
    priceRange: state.price || undefined,
  };
}

/**
 * The search page body: filters, results count and the listing grid. Used by /businesses
 * and by the category / city pages, which add their own heading, intro and breadcrumbs.
 */
export async function BrowseView({
  state,
  heading,
  lead,
  intro,
  resultsHeading,
  crumbs,
  ownCategories,
}: {
  state: SearchState;
  heading?: string;
  /** A paragraph under the H1 (see BusinessSearch) */
  lead?: ReactNode;
  intro?: (businesses: Awaited<ReturnType<typeof searchBusinesses>>) => ReactNode;
  /** Category / city pages: the H2 above the results, from their count */
  resultsHeading?: (count: number) => string | undefined;
  /** Category / city pages: BreadcrumbList + ItemList JSON-LD */
  crumbs?: Crumb[];
  /** A type page's own categories: their cards' tag doesn't link back to the page they're on */
  ownCategories?: string[];
}) {
  const [{ groups, cities, groupSlugs, citySlugs }, businesses] = await Promise.all([
    getBrowseData(),
    searchBusinesses(toBusinessFilters(state)),
  ]);
  // Listings on the מכירה מהירה and מודגש packages get the bigger TierCard with a description
  const tierOf = (b: (typeof businesses)[number]) => activeTier(b);
  const snippets = await getDescriptionSnippets(businesses.filter((b) => tierOf(b) !== "basic").map((b) => b.id));

  return (
    <>
      {crumbs && (
        <JsonLd
          data={browseJsonLd(
            crumbs,
            heading ?? crumbs[crumbs.length - 1].name,
            businesses.map((b) => ({ name: b.title, path: getListingPath(b) }))
          )}
        />
      )}
      <BusinessSearch
        state={state}
        cities={cities.map(({ id, name }) => ({ id, name }))}
        categoryGroups={groups.map((g) => ({
          id: g.id,
          name: g.name,
          categories: g.categories.map(({ id, name }) => ({ id, name })),
        }))}
        groupSlugs={groupSlugs}
        citySlugs={citySlugs}
        heading={heading}
        lead={lead}
        intro={intro?.(businesses)}
        resultCount={businesses.length}
        resultsHeading={resultsHeading?.(businesses.length)}
        saveFilters={savableFilters(state)}
      >
        {businesses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
            <p className="text-lg font-bold text-slate-800">לא מצאנו עסקים שמתאימים לחיפוש</p>
            <p className="mt-1 text-sm text-slate-500">נסו מילים אחרות או פחות סינונים</p>
            <Link
              href="/businesses"
              scroll={false}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              ניקוי הסינון
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {businesses.map((business, i) => {
              const tier = tierOf(business);
              const card =
                tier === "basic" ? (
                  <BusinessCard
                    business={business}
                    rowOnMobile
                    categoryHref={ownCategories?.includes(business.category.slug) ? undefined : typePathFor(business.category.slug)}
                  />
                ) : (
                  <div className="col-span-full">
                    <TierCard business={business} tier={tier} description={snippets[business.id] ?? ""} />
                  </div>
                );
              // The alert prompt after the 9th result, or after the last one in a shorter list
              const promptHere = i === Math.min(ALERT_PROMPT_AFTER, businesses.length) - 1;
              return (
                <Fragment key={business.id}>
                  {card}
                  {promptHere && <AlertPromptCard />}
                </Fragment>
              );
            })}
          </div>
        )}
      </BusinessSearch>
    </>
  );
}
