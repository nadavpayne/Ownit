"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { REGIONS, type RegionValue } from "@/lib/regions";

export type LocationValue = { region: RegionValue | ""; cityId: string };

const regionLabel = (value: RegionValue) => REGIONS.find((r) => r.value === value)!.label;

function regionOfCity(name: string): RegionValue | null {
  return REGIONS.find((r) => (r.cities as readonly string[]).includes(name))?.value ?? null;
}

/**
 * City field picked in two steps: first a region, then a city in it. With
 * `allowRegion` the second step also offers the whole region (for search);
 * without it the result is always a single city.
 */
export function LocationPicker({
  cities,
  value,
  onChange,
  allowRegion = false,
  placeholder,
  clearLabel,
  fieldName,
  fieldClassName,
  placeholderClassName = "text-slate-400",
  caret,
  id,
}: {
  cities: { id: string; name: string }[];
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  allowRegion?: boolean;
  /** Shown in the field while nothing is chosen */
  placeholder: string;
  /** First row of step one, clears the choice (e.g. "כל הארץ"). Left out when a city is required. */
  clearLabel?: string;
  /** For screen readers: "<fieldName>: <current choice>" */
  fieldName: string;
  fieldClassName: string;
  placeholderClassName?: string;
  /** Replaces the default chevron at the end of the field */
  caret?: ReactNode;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  // null = choosing a region; set = choosing within that region
  const [browsing, setBrowsing] = useState<RegionValue | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const city = cities.find((c) => c.id === value.cityId);
  const display = city ? city.name : value.region ? `אזור ה${regionLabel(value.region)}` : null;

  function openPanel() {
    // Reopen where the current choice is, so changing city is one tap
    setBrowsing(city ? regionOfCity(city.name) : value.region || null);
    setOpen(true);
  }

  function choose(next: LocationValue) {
    onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  }

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Move focus into the list when it opens or switches step, and scroll the
  // whole list on screen (on phones it often opens near the bottom)
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open, browsing]);

  const regionCities = browsing
    ? cities
        .filter((c) => regionOfCity(c.name) === browsing)
        .sort((a, b) => a.name.localeCompare(b.name, "he"))
    : [];

  const item =
    "flex w-full items-center justify-between gap-2 px-4 py-2.5 text-start text-base text-slate-800 hover:bg-brand-50 focus:bg-brand-50 focus:outline-none";
  const check = <span aria-hidden="true" className="text-brand-600">✓</span>;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-label={display ? `${fieldName}: ${display}` : fieldName}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? setOpen(false) : openPanel())}
        className={`${fieldClassName} flex items-center justify-between gap-2 text-start`}
      >
        <span className={`truncate ${display ? "" : placeholderClassName}`}>{display ?? placeholder}</span>
        {caret ?? (
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0 text-slate-500">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
          </svg>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className="absolute start-0 top-full z-30 mt-1 w-full min-w-64 overflow-hidden rounded-xl border border-slate-200 bg-white text-start shadow-xl"
        >
          {browsing === null ? (
            <ul className="py-1">
              {clearLabel && (
                <li>
                  <button type="button" className={item} onClick={() => choose({ region: "", cityId: "" })}>
                    {clearLabel}
                    {!value.region && !value.cityId && check}
                  </button>
                </li>
              )}
              {REGIONS.map((r) => (
                <li key={r.value}>
                  <button type="button" className={item} onClick={() => setBrowsing(r.value)}>
                    {r.label}
                    <span aria-hidden="true" className="text-slate-400">‹</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-1.5 border-b border-slate-100 px-4 py-2.5 text-start text-sm font-semibold text-brand-700 hover:bg-brand-50 focus:bg-brand-50 focus:outline-none"
                onClick={() => setBrowsing(null)}
              >
                <span aria-hidden="true">→</span> כל האזורים
              </button>
              <ul className="max-h-64 overflow-y-auto py-1">
                {allowRegion && (
                  <li>
                    <button type="button" className={`${item} font-semibold`} onClick={() => choose({ region: browsing, cityId: "" })}>
                      כל אזור ה{regionLabel(browsing)}
                      {value.region === browsing && !value.cityId && check}
                    </button>
                  </li>
                )}
                {regionCities.map((c) => (
                  <li key={c.id}>
                    <button type="button" className={item} onClick={() => choose({ region: "", cityId: c.id })}>
                      {c.name}
                      {value.cityId === c.id && check}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
