import { SearchBar } from "@/components/home/SearchBar";
import { BusinessCard } from "@/components/business/BusinessCard";
import { SaveSearchButton } from "@/components/business/SaveSearchButton";
import { getCategoryGroups, getCities, searchBusinesses } from "@/lib/queries";
import { parsePriceRange } from "@/lib/priceRanges";

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const { minPrice, maxPrice } = parsePriceRange(firstValue(params.priceRange));

  const filters = {
    cityId: firstValue(params.cityId),
    categoryId: firstValue(params.categoryId),
    groupId: firstValue(params.groupId),
    type: firstValue(params.type),
    priceRange: firstValue(params.priceRange),
  };
  const hasActiveFilters = Object.values(filters).some(Boolean);

  const [categoryGroups, cities, businesses] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    searchBusinesses({
      cityId: firstValue(params.cityId) || undefined,
      categoryId: firstValue(params.categoryId) || undefined,
      groupId: firstValue(params.groupId) || undefined,
      type: (firstValue(params.type) as "SALE" | "PARTNERSHIP" | "FRANCHISE") || undefined,
      minPrice,
      maxPrice,
      sort: (firstValue(params.sort) as "newest" | "price_asc" | "price_desc") || "newest",
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-slate-900">עסקים למכירה</h1>

      <div className="mb-8">
        <SearchBar cities={cities} categoryGroups={categoryGroups} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{businesses.length} עסקים נמצאו</p>
        {hasActiveFilters && <SaveSearchButton filters={filters} />}
      </div>

      {businesses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">
          לא נמצאו עסקים התואמים את החיפוש. נסו להרחיב את הפילטרים.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      )}
    </div>
  );
}
