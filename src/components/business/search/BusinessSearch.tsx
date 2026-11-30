"use client";

import { useCallback, useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { trackMetaEvent } from "@/lib/metaPixel";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { SaveSearchButton } from "@/components/business/SaveSearchButton";
import { FilterSheet } from "@/components/business/search/FilterSheet";
import {
  SORT_OPTIONS,
  clearFilters,
  countActiveFilters,
  rangeChipLabel,
  searchPath,
  type SearchState,
  type SlugLookup,
  type SortValue,
} from "@/lib/businessSearch";
import { PRICE_RANGES } from "@/lib/priceRanges";
import { REGIONS } from "@/lib/regions";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";

const QUERY_DELAY_MS = 300;

type CategoryGroup = { id: string; name: string; categories: { id: string; name: string }[] };

type Chip = { key: string; label: string; clear: (state: SearchState) => SearchState };

function buildChips(state: SearchState, cities: { id: string; name: string }[], groups: CategoryGroup[]): Chip[] {
  const chips: Chip[] = [];
  if (state.city) {
    const name = cities.find((c) => c.id === state.city)?.name ?? "עיר";
    chips.push({ key: "city", label: name, clear: (s) => ({ ...s, city: "" }) });
  } else if (state.region) {
    const label = REGIONS.find((r) => r.value === state.region)?.area ?? "אזור";
    chips.push({ key: "region", label, clear: (s) => ({ ...s, region: "" }) });
  }
  if (state.category) {
    const name = groups.find((g) => g.id === state.category)?.name ?? "תחום";
    chips.push({ key: "category", label: name, clear: (s) => ({ ...s, category: "" }) });
  }
  if (state.categoryId) {
    const ids = state.categoryId.split(",");
    const name = groups.flatMap((g) => g.categories).filter((c) => ids.includes(c.id)).map((c) => c.name).join(" / ") || "קטגוריה";
    chips.push({ key: "categoryId", label: name, clear: (s) => ({ ...s, categoryId: "" }) });
  }
  if (state.type) {
    chips.push({ key: "type", label: BUSINESS_TYPE_LABELS[state.type], clear: (s) => ({ ...s, type: "" }) });
  }
  if (state.price) {
    chips.push({ key: "price", label: rangeChipLabel(state.price), clear: (s) => ({ ...s, price: "" }) });
  }
  if (state.profit) {
    chips.push({ key: "profit", label: `רווח ${rangeChipLabel(state.profit)}`, clear: (s) => ({ ...s, profit: "" }) });
  }
  return chips;
}

function resultsCountLabel(count: number) {
  if (count === 1) return "עסק אחד נמצא";
  return `${count} עסקים נמצאו`;
}

function Caret() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor" className="pointer-events-none h-3 w-3 shrink-0 text-slate-400">
      <path d="M1.5 4h9L6 9z" />
    </svg>
  );
}

// Colors are separate variants: a later class can't override a conflicting one in Tailwind
const CHIP =
  "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";
const CHIP_PLAIN = "border-slate-200 bg-white text-slate-800 hover:border-slate-300";
const CHIP_ACTIVE = "border-navy-700 bg-navy-700 text-white hover:bg-navy-900";
const CHIP_REMOVABLE = "border-brand-200 bg-brand-50 text-brand-900 hover:border-brand-400";

// Desktop inline filters
const DESKTOP_FIELD =
  "h-11 w-full appearance-none rounded-xl border border-white/0 bg-white ps-3.5 text-[15px] text-slate-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 has-[option[value='']:checked]:text-slate-500 [&_option]:text-slate-900";
const DESKTOP_SELECT = `${DESKTOP_FIELD} pe-9`;

export function BusinessSearch({
  state: serverState,
  cities,
  categoryGroups,
  resultCount,
  saveFilters,
  groupSlugs,
  citySlugs,
  heading = "עסקים למכירה",
  lead,
  intro,
  resultsHeading,
  children,
}: {
  state: SearchState;
  cities: { id: string; name: string }[];
  categoryGroups: CategoryGroup[];
  resultCount: number;
  /** Set when the current search can be saved as-is (see the page for when it can't) */
  saveFilters: { cityId?: string; categoryId?: string; groupId?: string; type?: string; priceRange?: string } | null;
  /** id → slug, so a category / city-only search goes to its clean page */
  groupSlugs: SlugLookup;
  citySlugs: SlugLookup;
  /** The page's H1 (category / city pages have their own) */
  heading?: string;
  /** A paragraph right under the H1, above the search bar (server-rendered, for search engines) */
  lead?: ReactNode;
  /** Short text under the results count, on category / city pages */
  intro?: ReactNode;
  /** Category / city pages: an H2 that takes the results count's place ("12 עסקים למכירה בנתניה") */
  resultsHeading?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Chips, selects and sort show a change at once; the results follow when the server answers
  const [state, setOptimisticState] = useOptimistic(serverState);

  // ---- Text search: typed text goes to the URL 300ms after the last keystroke
  const [query, setQuery] = useState(serverState.q);
  const inputRef = useRef<HTMLInputElement>(null);
  // When the URL's q changes from outside (Back, "ניקוי הסינון") the box follows it. Not while the box
  // is being typed in: our own debounced updates come back late, and an older one would wipe newer letters.
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setQuery(serverState.q);
  }, [serverState.q]);
  const queryTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(queryTimer.current), []);

  // Meta's Search: a search that arrived in the URL (the home page's search bar, a shared link)…
  useEffect(() => {
    if (window.location.search && (countActiveFilters(serverState) > 0 || serverState.q)) trackMetaEvent("Search");
    // Once, for the search the page opened with; later ones are sent by navigate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = useCallback(
    (next: SearchState, mode: "push" | "replace" = "push") => {
      clearTimeout(queryTimer.current);
      // …and every search or filter change made here (never the typed text itself)
      if (countActiveFilters(next) > 0 || next.q) trackMetaEvent("Search");
      startTransition(() => {
        setOptimisticState(next);
        router[mode](searchPath(next, groupSlugs, citySlugs), { scroll: false });
      });
    },
    [router, setOptimisticState, groupSlugs, citySlugs]
  );

  /** A filter change, keeping whatever is typed in the box right now */
  function applyFilters(next: SearchState) {
    navigate({ ...next, q: query.trim() });
  }

  function onQueryChange(value: string) {
    setQuery(value);
    clearTimeout(queryTimer.current);
    queryTimer.current = setTimeout(() => {
      const q = value.trim();
      // Typing replaces the history entry, so Back doesn't step through every letter
      if (q !== state.q) navigate({ ...state, q }, "replace");
    }, QUERY_DELAY_MS);
  }

  // ---- The photo covers the title and the search bar, sized to them. The CSS
  // height is the first-paint guess; JS measures it exactly.
  const titleRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [heroHeight, setHeroHeight] = useState<number | null>(null);
  useEffect(() => {
    const title = titleRef.current;
    const bar = barRef.current;
    if (!title || !bar) return;
    const observer = new ResizeObserver(() => setHeroHeight(title.offsetHeight + bar.offsetHeight));
    observer.observe(title);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  // ---- Filter sheet (phones)
  const [sheetOpen, setSheetOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const chips = buildChips(state, cities, categoryGroups);
  const activeCount = countActiveFilters(state);
  const groupOptions = categoryGroups.map((g) => ({ value: g.id, label: g.name }));
  const sortLabel = SORT_OPTIONS.find((o) => o.value === state.sort)?.short;

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[176px] overflow-hidden md:h-[233px]"
        style={heroHeight ? { height: heroHeight } : undefined}
      >
        {/* Wide, short crop: keep the storefronts in view rather than the sky */}
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
      </div>

      <div ref={titleRef} className="relative px-4 pb-1 pt-5 text-center text-white md:pb-2 md:pt-10">
        <h1 className={`text-[26px] font-extrabold leading-tight md:text-4xl ${HERO_TITLE_SHADOW}`}>{heading}</h1>
        {lead && <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-white/95 text-shadow-[0_1px_6px_rgb(0_0_0_/_55%)] md:text-base">{lead}</p>}
      </div>

      {/* Scrolls away with the page (only the site header stays pinned). z-30 keeps
          the filter dropdowns above the results. */}
      <div ref={barRef} className="relative z-30 py-3 md:pb-5">
        <div className="mx-auto max-w-6xl px-4">
          <form
            role="search"
            className="mx-auto max-w-2xl"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ ...state, q: query.trim() }, "replace");
              // Close the phone keyboard to show the results
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <label htmlFor="business-search" className="sr-only">
              חיפוש עסקים
            </label>
            <div className="relative">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={inputRef}
                id="business-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="חפשו עסק, עיר או תחום..."
                // 17px: iOS zooms into inputs under 16px
                className="h-12 w-full rounded-xl bg-white pe-11 ps-11 text-[17px] text-slate-900 shadow-xl placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-400 md:h-13 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="ניקוי החיפוש"
                  onClick={() => {
                    setQuery("");
                    navigate({ ...state, q: "" }, "replace");
                  }}
                  className="absolute end-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              )}
            </div>
          </form>

          {/* Desktop: the filters inline */}
          <div className="mx-auto mt-3 hidden max-w-4xl grid-cols-3 gap-2 md:grid">
            <LocationPicker
              cities={cities}
              value={{ region: state.region, cityId: state.city }}
              onChange={(location) => applyFilters({ ...state, region: location.region, city: location.cityId })}
              allowRegion
              placeholder="כל הארץ"
              clearLabel="כל הארץ"
              fieldName="מיקום"
              fieldClassName={`${DESKTOP_FIELD} pe-3.5`}
              caret={<Caret />}
            />
            <div className="relative">
              <select
                aria-label="תחום"
                value={state.category}
                onChange={(e) => applyFilters({ ...state, category: e.target.value, categoryId: "" })}
                className={DESKTOP_SELECT}
              >
                <option value="">כל התחומים</option>
                {groupOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span className="absolute end-3.5 top-1/2 -translate-y-1/2">
                <Caret />
              </span>
            </div>
            <div className="relative">
              <select
                aria-label="טווח מחיר"
                value={state.price}
                onChange={(e) => applyFilters({ ...state, price: e.target.value })}
                className={DESKTOP_SELECT}
              >
                <option value="">כל טווחי המחיר</option>
                {PRICE_RANGES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span className="absolute end-3.5 top-1/2 -translate-y-1/2">
                <Caret />
              </span>
            </div>
          </div>

          {/* Chips: "סינון" (phones) + one per active filter. Scrolls sideways on phones. */}
          <div
            className={`no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 md:mx-auto md:mt-3 md:max-w-4xl md:flex-wrap md:justify-center md:overflow-visible md:px-0 ${
              chips.length === 0 ? "md:hidden" : ""
            }`}
          >
            <button
              ref={filterButtonRef}
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSheetOpen(true)}
              className={`${CHIP} md:hidden ${activeCount > 0 ? CHIP_ACTIVE : CHIP_PLAIN}`}
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              סינון{activeCount > 0 && ` (${activeCount})`}
            </button>
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                aria-label={`הסרת הסינון: ${chip.label}`}
                onClick={() => applyFilters(chip.clear(state))}
                className={`${CHIP} ${CHIP_REMOVABLE}`}
              >
                {chip.label}
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="h-3 w-3 text-brand-700">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            ))}
            {chips.length > 1 && (
              <button type="button" onClick={() => applyFilters(clearFilters(state))} className={`${CHIP} border-slate-200 bg-white text-slate-600 hover:border-slate-300`}>
                ניקוי הכול
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-8 pt-3 md:pt-6">
        <div className="mb-3 flex items-center justify-between gap-2 md:mb-4">
          {resultsHeading ? (
            <h2 className="text-sm font-medium text-slate-600" aria-live="polite">
              {resultsHeading}
            </h2>
          ) : (
            <p className="text-sm font-medium text-slate-600" aria-live="polite">
              {resultsCountLabel(resultCount)}
            </p>
          )}
          <div className="flex items-center gap-1">
            {saveFilters && <SaveSearchButton filters={saveFilters} />}
            {/* A short label shows the choice; the native select over it does the picking */}
            <div className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white pe-2.5 ps-3 text-sm text-slate-800 focus-within:ring-2 focus-within:ring-brand-100">
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3.5 w-3.5 text-slate-500">
                <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
              </svg>
              <span className="whitespace-nowrap">{sortLabel}</span>
              <Caret />
              <select
                aria-label="מיון"
                value={state.sort}
                onChange={(e) => applyFilters({ ...state, sort: e.target.value as SortValue })}
                // 16px keeps iOS from zooming in when it opens
                className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className={`transition-opacity ${isPending ? "opacity-60" : ""}`} aria-busy={isPending}>
          {children}
        </div>
        {/* The page's summary paragraph (for search engines) sits under the results, not above them */}
        {intro && <div className="mt-10 max-w-3xl text-sm leading-relaxed text-slate-600">{intro}</div>}
      </div>

      {sheetOpen && (
        <FilterSheet
          initial={{ ...state, q: query.trim() }}
          initialCount={resultCount}
          cities={cities}
          groupOptions={groupOptions}
          onApply={(next) => {
            setSheetOpen(false);
            applyFilters(next);
          }}
          onClose={closeSheet}
          returnFocusRef={filterButtonRef}
        />
      )}
    </div>
  );
}
