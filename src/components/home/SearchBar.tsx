import { Button } from "@/components/ui/Button";
import { ANY_PRICE_RANGE, PRICE_RANGES } from "@/lib/priceRanges";
import { LocationFields } from "@/components/home/LocationFields";

type CategoryGroupWithCategories = {
  id: string;
  name: string;
  categories: { id: string; name: string }[];
};

// Phones: three stacked, borderless fields separated by hairlines, with a
// full-width search button underneath. md+: one row of bordered fields.
// Text stays at 16px or more so iOS doesn't zoom in on focus.
const FIELD =
  "h-14 w-full bg-transparent px-4 text-[17px] text-slate-900 focus:outline-none focus-visible:bg-slate-50 md:h-12 md:rounded-xl md:border md:border-slate-300 md:bg-white md:px-3 md:text-base md:focus:border-brand-500 md:focus:ring-2 md:focus:ring-brand-100 md:focus-visible:bg-white";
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
  return <Caret className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 md:left-3" />;
}

export function SearchBar({
  cities,
  categoryGroups,
  initialRegion,
  initialCityId,
  initialGroupId,
  initialPriceRange,
  onWhite = false,
}: {
  cities: { id: string; name: string }[];
  categoryGroups: CategoryGroupWithCategories[];
  initialRegion?: string;
  initialCityId?: string;
  initialGroupId?: string;
  initialPriceRange?: string;
  /** On a white page (not the home hero photo) the shadow alone loses the top edge, so add a frame. */
  onWhite?: boolean;
}) {
  return (
    <form
      action="/businesses"
      method="get"
      className={`grid grid-cols-1 rounded-2xl bg-white p-2 text-start md:grid-cols-[1.4fr_1fr_1fr_auto] md:gap-2 md:p-3 ${
        onWhite ? "border border-slate-300 shadow-[0_2px_14px_rgb(15_23_42_/_0.10)]" : "shadow-xl"
      }`}
    >
      <div className={DIVIDER}>
        <LocationFields
          cities={cities}
          initialRegion={initialRegion}
          initialCityId={initialCityId}
          fieldClassName={FIELD}
          placeholder="בחר מיקום"
          caret={<Caret />}
        />
      </div>

      <div className={`relative ${DIVIDER}`}>
        <select name="groupId" aria-label="תחום" defaultValue={initialGroupId ?? ""} className={SELECT}>
          <option value="">בחר תחום</option>
          {categoryGroups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
        <SelectCaret />
      </div>

      <div className="relative">
        <select name="priceRange" aria-label="טווח מחירים" defaultValue={initialPriceRange ?? ""} className={SELECT}>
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

      <Button type="submit" className="mt-2 h-13 w-full text-base md:mt-0 md:h-12 md:w-auto md:px-8">
        חיפוש
      </Button>
    </form>
  );
}
