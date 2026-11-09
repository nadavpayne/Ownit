import { cache } from "react";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { CITY_SLUGS, cityNameFromSlug } from "@/lib/seo/slugs";
import type { SlugLookup } from "@/lib/businessSearch";
import { formatPrice } from "@/lib/format";
import { priceStats } from "@/lib/priceStats";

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
const SEARCH_NAMES: Record<string, string> = { restaurants: "מסעדות ובתי קפה" };

/** The group's name as buyers search for it. */
export const searchName = (group: { name: string; slug?: string }) => (group.slug && SEARCH_NAMES[group.slug]) || group.name;

/** H1 and <title>: "מסעדנות למכירה בתל אביב-יפו", "עסקים למכירה בחיפה", "זכיינות למכירה". */
export function browseHeading({ group, city }: Scope): string {
  const what = group ? `${searchName(group)} למכירה` : "עסקים למכירה";
  return city ? `${what} ב${city.name}` : what;
}

/** "בתחום מסעדנות בתל אביב-יפו" */
function scopePhrase({ group, city }: Scope): string {
  return [group && `בתחום ${group.name}`, city && `ב${city.name}`].filter(Boolean).join(" ");
}

const countLabel = (n: number) => (n === 1 ? "עסק אחד" : `${n} עסקים`);

/** Meta description, with the live listing count. */
export function browseDescription(scope: Scope, count: number): string {
  const lead = count > 0 ? `${countLabel(count)} למכירה ${scopePhrase(scope)}` : `עסקים למכירה ${scopePhrase(scope)}`;
  return `${lead} – קונים עסק ישירות מהבעלים, בלי עמלת תיווך. סננו לפי מחיר, אזור ומחזור.`;
}

/**
 * Real asking-price facts for the listings shown: the kind of concrete line search and AI
 * engines quote. Hidden prices and rentals are left out (and said so when some are hidden).
 */
function priceSentence(listings: { price: { toString(): string } | null; type: string }[]): string {
  const stats = priceStats(listings);
  if (!stats) return "";
  const partial = stats.priced < listings.length ? " (בעסקים שהמחיר שלהם מפורסם)" : "";
  if (stats.priced === 1) return `המחיר המבוקש${partial}: ${formatPrice(stats.min)}. `;
  return `המחירים המבוקשים${partial} נעים בין ${formatPrice(stats.min)} ל-${formatPrice(stats.max)}, והמחיר החציוני הוא ${formatPrice(stats.median)}. `;
}

/** The short paragraph above the results, from the listings shown. */
export function browseIntro(scope: Scope, listings: { price: { toString(): string } | null; type: string }[]): string {
  const count = listings.length;
  if (count === 0) {
    return `כרגע אין עסקים למכירה ${scopePhrase(scope)}. עסקים חדשים מתווספים כל הזמן – שמרו את החיפוש וקבלו התראה כשיעלה עסק מתאים.`;
  }
  return (
    `ב-Ownit ${count === 1 ? "מוצע" : "מוצעים"} כרגע ${countLabel(count)} למכירה ${scopePhrase(scope)}. ` +
    priceSentence(listings) +
    "כל המודעות מתפרסמות על ידי בעלי העסקים עצמם, בלי מתווך, ופניות של קונים מגיעות לצוות Ownit, שמעביר אותן למוכר. " +
    "אפשר לצמצם את הרשימה לפי מחיר, אזור ומחזור."
  );
}
