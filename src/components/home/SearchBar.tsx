import { Button } from "@/components/ui/Button";
import { ANY_PRICE_RANGE, PRICE_RANGES } from "@/lib/priceRanges";
import { LocationFields } from "@/components/home/LocationFields";
import { SINGLE_CATEGORY_OPTIONS, SINGLE_CATEGORY_PREFIX } from "@/lib/businessSearch";

type CategoryGroupWithCategories = {
  id: string;
  name: string;
  categories: { id: string; name: string; slug: string }[];
};

// Phones: three stacked, borderless fields separated by hairlines, with a
// full-width search button underneath. md+: one row of bordered fields.
// Text stays at 16px or more so iOS doesn't zoom in on focus.
const FIELD =
  "h-10 w-full bg-transparent px-3 text-base text-slate-900 focus:outline-none focus-visible:bg-slate-50 md:h-12 md:rounded-xl md:border md:border-slate-300 md:bg-white md:px-3 md:text-base md:focus:border-brand-500 md:focus:ring-2 md:focus:ring-brand-100 md:focus-visible:bg-white";
// Native arrow hidden so all three fields share the same caret; gray while the
// "בחר …" option is selected
const SELECT = `${FIELD} appearance-none pe-10 has-[option[value='']:checked]:text-slate-500 [&_option]:text-slate-900`;
// Hairline between the stacked fields on phones only
const DIVIDER = "border-b border-slate-100 md:border-0";

function Caret({ className = "" }: { className?: string }) {
  return (
    // width/height attributes keep it 12px even if the stylesheet hasn't loaded —
    // an unsized SVG would stretch across the whole field
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor" className={`h-3 w-3 shrink-0 text-slate-400 ${className}`}>
      <path d="M1.5 4h9L6 9z" />
    </svg>
  );
}

/** Caret for a native select, which can't contain children */
function SelectCaret() {
  return <Caret className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 md:left-3" />;
}

/**
 * The home hero's search. Submits to /businesses with the same params the
 * results page reads (region / city, category, price).
 */
export function SearchBar({
  cities,
  categoryGroups,
}: {
  cities: { id: string; name: string }[];
  categoryGroups: CategoryGroupWithCategories[];
}) {
  return (
    <form
      action="/businesses"
      method="get"
      className="grid grid-cols-1 rounded-xl bg-white p-1.5 text-start md:rounded-2xl shadow-xl md:grid-cols-[1.4fr_1fr_1fr_auto] md:gap-2 md:p-3"
    >
      {/* Free text, the same "q" the results page's search box uses; a full row above the filters on md+ */}
      <div className={`relative ${DIVIDER} md:col-span-4`}>
        <input
          type="search"
          name="q"
          aria-label="חיפוש חופשי"
          placeholder="חפשו עסק, עיר או תחום..."
          maxLength={100}
          enterKeyHint="search"
          className={`${FIELD} pe-11 placeholder:text-slate-500 [&::-webkit-search-cancel-button]:appearance-none`}
        />
        {/* The same magnifier as the results page's search box; it also submits */}
        <button
          type="submit"
          aria-label="חיפוש"
          className="absolute end-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-brand-600 hover:bg-brand-50 hover:text-brand-700"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5 animate-[search-hop_1s_ease-in-out_infinite]">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </div>

      <div className={DIVIDER}>
        <LocationFields
          cities={cities}
          fieldClassName={FIELD}
          placeholder="בחר מיקום"
          caret={<Caret />}
        />
      </div>

      <div className={`relative ${DIVIDER}`}>
        <select name="category" aria-label="תחום" defaultValue="" className={SELECT}>
          <option value="">בחר תחום</option>
          {categoryGroups.flatMap((group) => [
            <option key={group.id} value={group.id}>
              {group.name}
            </option>,
            // A category searched for on its own (בתי קפה), right under its group
            ...group.categories
              .filter((c) => SINGLE_CATEGORY_OPTIONS[c.slug])
              .map((c) => (
                <option key={c.id} value={`${SINGLE_CATEGORY_PREFIX}${c.id}`}>
                  {SINGLE_CATEGORY_OPTIONS[c.slug]}
                </option>
              )),
          ])}
        </select>
        <SelectCaret />
      </div>

      <div className="relative">
        <select name="price" aria-label="טווח מחירים" defaultValue="" className={SELECT}>
          {/* Placeholder only — the list itself starts with "any range" */}
          <option value="" hidden>
            בחר טווח מחירים
          </option>
          <option value={ANY_PRICE_RANGE.value}>{ANY_PRICE_RANGE.label}</option>
          {PRICE_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </select>
        <SelectCaret />
      </div>

      <Button type="submit" className="mt-1.5 h-10 w-full text-sm md:text-base md:mt-0 md:h-12 md:w-auto md:px-8">
        חיפוש
      </Button>
    </form>
  );
}
