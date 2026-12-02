import Link from "next/link";
import type { Metadata } from "next";
import { BrowseView } from "@/components/business/search/BrowseView";
import { CityLinks } from "@/components/seo/CityLinks";
import { RestaurantTypes } from "@/components/business/search/RestaurantTypes";
import { BuyerFaq } from "@/components/business/search/BuyerFaq";
import { countBusinesses } from "@/lib/queries";
import { browseHeading, browseResultsHeading, getBrowseData } from "@/lib/browse";
import { parseSearchParams, searchPath } from "@/lib/businessSearch";
import { permanentRedirect } from "next/navigation";
import { socialMetadata } from "@/lib/seo/social";
import { browsePath } from "@/lib/seo/slugs";
import { typePathFor } from "@/lib/seo/typePages";
import type { SearchState } from "@/lib/businessSearch";

/**
 * "{category group} למכירה" / "… ב{city}" when filtered to a group or city, else "עסקים למכירה".
 * The canonical is the clean category / city page, so ?category= / ?city= links (and any other
 * filters on top) fold into it.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const state = parseSearchParams(await searchParams);
  const { category, city } = state;
  const { groups, cities, groupSlugs, citySlugs } = await getBrowseData();
  const group = category ? groups.find((g) => g.id === category) : undefined;
  const cityRow = city && citySlugs[city] ? cities.find((c) => c.id === city) : undefined;
  // The plain /businesses page leads with the live count (SEO task of 22.11.2026); its filters fold into it
  const title =
    group || cityRow
      ? browseHeading({ group, city: cityRow })
      : `עסקים למכירה ללא תיווך – ${await countBusinesses({})} עסקים פעילים בכל הארץ`;
  const description = "עסקים למכירה בכל הארץ – מסעדות, קיוסקים, חנויות, זכיינות ועוד. סננו לפי תחום, מיקום ומחיר.";
  const canonical =
    (await typePageFor(state)) ??
    browsePath({ category: group && groupSlugs[group.id], city: cityRow && citySlugs[cityRow.id] });
  return {
    title: group || cityRow ? title : { absolute: `${title} | Ownit` },
    description,
    alternates: { canonical },
    ...socialMetadata({ title: `${title} | Ownit`, description, url: canonical }),
  };
}

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseSearchParams(params);
  // Old ?category= / ?city= / ?categoryId= links (no other filter) → 308 to the clean landing page, keeping tracking tags
  const lookups = await slugLookups();
  const type = searchPath({ ...state, categoryId: "" }, ...lookups) === "/businesses" ? await typePageFor(state) : undefined;
  const clean = type ?? searchPath(state, ...lookups);
  if (clean !== "/businesses" && !clean.startsWith("/businesses?")) {
    const tags = Object.entries(params).filter(([k, v]) => TRACKING.test(k) && typeof v === "string") as [string, string][];
    permanentRedirect(tags.length ? `${clean}?${new URLSearchParams(tags)}` : clean);
  }
  // Live listings with no filters: the same query as the results count (the H2) on the unfiltered page
  const total = await countBusinesses({});
  // BreadcrumbList + ItemList only for the unfiltered list: filtered views fold into this canonical
  const unfiltered = Object.keys(params).every((k) => TRACKING.test(k));
  return (
    <>
      {/* The count line is an H2, so the page's headings run H1 → H2 → H3 (the listing cards) */}
      <BrowseView
        state={state}
        heading="עסקים למכירה ללא תיווך – ישירות מהבעלים"
        crumbs={unfiltered ? [{ name: "דף הבית", path: "/" }, { name: "עסקים למכירה", path: "/businesses" }] : undefined}
        resultsHeading={(count) => browseResultsHeading({}, count)}
        lead={`באתר יש היום ${total} עסקים למכירה בכל הארץ: מסעדות ובתי קפה, קיוסקים ומינימרקטים, חנויות, מכוני יופי, זכיינויות ועוד. העסקים מוצעים ישירות על ידי הבעלים, בלי מתווך ובלי עמלה. אפשר לסנן לפי תחום, עיר ומחיר, ולשלוח פנייה לכל עסק בחינם.`}
        intro={() => (
          <p>
            לפני שקונים:{" "}
            <Link href="/guides/buying-an-existing-business" className="font-semibold text-brand-700 underline-offset-2 hover:underline">12 בדיקות לפני שקונים</Link>
          </p>
        )}
      />
      <RestaurantTypes />
      <CityLinks />
      <BuyerFaq />
    </>
  );
}

const TRACKING = /^(utm_\w+|gclid|fbclid)$/;

/** The group and city slug lookups searchPath needs. */
async function slugLookups() {
  const { groupSlugs, citySlugs } = await getBrowseData();
  return [groupSlugs, citySlugs] as const;
}

/** The type page (/businesses/type/pizzeria) for a single-category search (?categoryId=), when that category has one. */
async function typePageFor(state: SearchState) {
  if (!state.categoryId) return undefined;
  const { groups } = await getBrowseData();
  const category = groups.flatMap((g) => g.categories).find((c) => c.id === state.categoryId);
  return category && typePathFor(category.slug);
}
