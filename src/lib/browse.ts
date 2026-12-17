import { cache } from "react";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { CITY_SLUGS, cityNameFromSlug } from "@/lib/seo/slugs";
import type { SlugLookup } from "@/lib/businessSearch";
import { formatPrice } from "@/lib/format";
import { isRealEstate, priceStats } from "@/lib/priceStats";

type IntroListing = { price: { toString(): string } | null; type: string; category: { slug: string } };

// Category / city browse pages (/businesses/category/…, /businesses/city/…): resolving
// their URL slugs, and the Hebrew heading, description and intro they show. No UI.

type Named = { id: string; name: string; slug: string };

/** Category groups and cities with their slugs, once per request (shared by metadata and the page). */
export const getBrowseData = cache(async () => {
  const [groups, cities] = await Promise.all([getCategoryGroups(), getCities()]);
  const groupSlugs: SlugLookup = Object.fromEntries(groups.map((g) => [g.id, g.slug]));
  const citySlugs: SlugLookup = Object.fromEntries(cities.filter((c) => CITY_SLUGS[c.name]).map((c) => [c.id, CITY_SLUGS[c.name]]));
  return { groups, cities, groupSlugs, citySlugs };
});

/** The group and city named by a browse URL's slugs; null when a given slug matches nothing. */
export async function resolveBrowse(categorySlug?: string, citySlug?: string) {
  const { groups, cities } = await getBrowseData();
  const group = categorySlug ? groups.find((g) => g.slug === categorySlug) : undefined;
  const cityName = citySlug ? cityNameFromSlug(citySlug) : undefined;
  const city = cityName ? cities.find((c) => c.name === cityName) : undefined;
  if ((categorySlug && !group) || (citySlug && !city)) return null;
  return {
    group: group && ({ id: group.id, name: group.name, slug: group.slug } satisfies Named),
    city: city && citySlug ? ({ id: city.id, name: city.name, slug: citySlug } satisfies Named) : undefined,
  };
}

type Scope = { group?: { name: string; slug?: string }; city?: { name: string } };

// Where a group's name isn't what buyers type into Google, the page heading uses this instead
// kiosk-minimarket: plural, and apart from the kiosks type page ("קיוסקים למכירה", SEO audit 24.11.2026)
const SEARCH_NAMES: Record<string, string> = { restaurants: "מסעדות ובתי קפה", "kiosk-minimarket": "קיוסקים ומינימרקטים" };

/** The group's name as buyers search for it. */
export const searchName = (group: { name: string; slug?: string }) => (group.slug && SEARCH_NAMES[group.slug]) || group.name;

/**
 * Live listings a category / city page needs before it's indexed, in the sitemap and linked.
 * Below it the page is a thin, near-duplicate "doorway" (Google's spam policy names city pages).
 * Category+city pages are the narrowest, so they need the most.
 */
export function minListingsToIndex({ category, city }: { category?: unknown; city?: unknown }): number {
  return category && city ? 3 : 2;
}

/** H1 and <title>: "מסעדנות למכירה בתל אביב-יפו", "עסקים למכירה בחיפה", "זכיינות למכירה". */
export function browseHeading({ group, city }: Scope): string {
  const what = group ? `${searchName(group)} למכירה` : "עסקים למכירה";
  return city ? `${what} ב${city.name}` : what;
}

/**
 * <title> before " | Ownit" (SEO package of 12.11.2026): a city page "עסקים למכירה בנתניה – ללא תיווך",
 * a category page "מסעדות ובתי קפה למכירה – ישירות מהבעלים", a category+city page its H1.
 */
export function browseTitle(scope: Scope): string {
  const heading = browseHeading(scope);
  // "ללא תיווך" is how searchers write it ("עסקים למכירה בירושלים ללא תיווך", analyst 07.12.2026)
  if (scope.city && !scope.group) return `${heading} – ללא תיווך`;
  // The exact "מסעדות למכירה" plus the singular, which the H1's "מסעדות ובתי קפה למכירה" splits (analyst 07.12.2026)
  if (scope.group?.slug === "restaurants" && !scope.city) return "מסעדות למכירה – מסעדה או בית קפה ישירות מהבעלים";
  if (scope.group && !scope.city) return `${heading} – ישירות מהבעלים`;
  return heading;
}

/**
 * The H2 above the results: "12 עסקים למכירה ולמסירה בנתניה" (city pages, keyword research 16.12.2026), "8 מסעדות ובתי קפה למכירה בנתניה",
 * "עסק אחד למכירה ולמסירה בנתניה". Undefined when there are no results (the page says so instead).
 */
export function browseResultsHeading(scope: Scope, count: number): string | undefined {
  if (count === 0) return undefined;
  const sale = scope.city && !scope.group ? "למכירה ולמסירה" : "למכירה";
  if (count === 1) return `עסק אחד ${sale} ${scopePhrase(scope)}`.trim();
  // A search name is a plural noun that reads after a number; a group name ("קיוסק ומינימרקט") doesn't
  const plural = scope.group?.slug && SEARCH_NAMES[scope.group.slug];
  return plural ? `${count} ${browseHeading(scope)}` : `${count} עסקים ${sale} ${scopePhrase(scope)}`.trim();
}

/** "בתחום מסעדנות בתל אביב-יפו" */
function scopePhrase({ group, city }: Scope): string {
  return [group && `בתחום ${group.name}`, city && `ב${city.name}`].filter(Boolean).join(" ");
}

const countLabel = (n: number) => (n === 1 ? "עסק אחד" : `${n} עסקים`);

/** City pages also say "ולמסירה": buyers search "עסקים למסירה ב[עיר]" (keyword research 09.12.2026). */
const forSale = ({ city }: Scope) => (city ? "למכירה ולמסירה" : "למכירה");

/** Meta description, with the live listing count. */
export function browseDescription(scope: Scope, count: number): string {
  const lead = count > 0 ? `${countLabel(count)} ${forSale(scope)} ${scopePhrase(scope)}` : `עסקים ${forSale(scope)} ${scopePhrase(scope)}`;
  return `${lead} – קונים עסק ישירות מהבעלים, בלי עמלת תיווך. סננו לפי מחיר, אזור ומחזור.`;
}

/**
 * Real asking-price facts for the listings shown: the kind of concrete line search and AI
 * engines quote. Hidden prices and rentals are left out (and said so when some are hidden).
 * Real estate (offices, warehouses) isn't a business price at all: dropped before counting,
 * and with nothing else priced there's no sentence.
 */
export function priceSentence(listings: IntroListing[]): string {
  const businesses = listings.filter((l) => !isRealEstate(l));
  const stats = priceStats(businesses);
  if (!stats) return "";
  const partial = stats.priced < businesses.length ? " (בעסקים שהמחיר שלהם מפורסם)" : "";
  if (stats.priced === 1) return `המחיר המבוקש${partial}: ${formatPrice(stats.min)}. `;
  return `המחירים המבוקשים${partial} נעים בין ${formatPrice(stats.min)} ל-${formatPrice(stats.max)}, והמחיר החציוני הוא ${formatPrice(stats.median)}. `;
}

/** The short paragraph above the results, from the listings shown. */
export function browseIntro(scope: Scope, listings: IntroListing[]): string {
  const count = listings.length;
  if (count === 0) {
    return `כרגע אין עסקים למכירה ${scopePhrase(scope)}. עסקים חדשים מתווספים כל הזמן – שמרו את החיפוש וקבלו התראה כשיעלה עסק מתאים.`;
  }
  return (
    `ב-Ownit ${count === 1 ? "מוצע" : "מוצעים"} כרגע ${countLabel(count)} ${forSale(scope)} ${scopePhrase(scope)}. ` +
    priceSentence(listings) +
    "כל המודעות מתפרסמות על ידי בעלי העסקים עצמם, ללא תיווך, ופניות של קונים מגיעות לצוות Ownit, שמעביר אותן לבעל העסק. " +
    "אפשר לצמצם את הרשימה לפי מחיר, אזור ומחזור."
  );
}
