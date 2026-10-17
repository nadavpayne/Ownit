import Link from "next/link";
import { BusinessCard } from "@/components/business/BusinessCard";
import { BusinessSearch } from "@/components/business/search/BusinessSearch";
import { getCategoryGroups, getCities, searchBusinesses } from "@/lib/queries";
import { parseSearchParams, toBusinessFilters, type SearchState } from "@/lib/businessSearch";

/**
 * What "שמירת חיפוש" can store, or null when it can't store this search as-is.
 * Saved searches have no text, region or profit fields yet, and saving a search
 * that uses them would silently widen it — so it's offered only without them.
 */
function savableFilters(state: SearchState) {
  const hasSavable = !!(state.city || state.category || state.categoryId || state.type || state.price);
  if (!hasSavable || state.q || state.region || state.profit) return null;
  return {
    cityId: state.city || undefined,
    groupId: state.category || undefined,
    categoryId: state.categoryId || undefined,
    type: state.type || undefined,
    priceRange: state.price || undefined,
  };
}

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const state = parseSearchParams(await searchParams);

  const [categoryGroups, cities, businesses] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    searchBusinesses(toBusinessFilters(state)),
  ]);

  return (
    <BusinessSearch
      state={state}
      cities={cities.map(({ id, name }) => ({ id, name }))}
      categoryGroups={categoryGroups.map((g) => ({
        id: g.id,
        name: g.name,
        categories: g.categories.map(({ id, name }) => ({ id, name })),
      }))}
      resultCount={businesses.length}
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
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} rowOnMobile />
          ))}
        </div>
      )}
    </BusinessSearch>
  );
}
