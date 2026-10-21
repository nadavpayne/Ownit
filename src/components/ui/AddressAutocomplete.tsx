"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/Field";
import { AddressMapPreview } from "@/components/ui/AddressMapPreview";
import {
  GOOGLE_MAPS_API_KEY,
  fetchAddressSuggestions,
  newSessionToken,
  resolveAddress,
  type AddressSuggestion,
} from "@/lib/googleMaps";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

/**
 * The listing's exact address: a text field that suggests real Israeli addresses
 * from Google Maps as the seller types (biased to the chosen city) and shows the
 * pick on a small map. Typing freely still works; without the Maps key it is a
 * plain text field.
 */
export function AddressAutocomplete({
  id,
  value,
  onChange,
  cityName,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** The city picked in the form, so suggestions stay in it */
  cityName?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const sessionRef = useRef<object | null>(null);
  // Set when the value changed from a pick, so it doesn't trigger another search
  const pickedRef = useRef(false);

  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) return;
    if (pickedRef.current) {
      pickedRef.current = false;
      return;
    }
    const input = value.trim();
    if (input.length < MIN_CHARS) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        sessionRef.current ??= await newSessionToken();
        const found = await fetchAddressSuggestions(input, sessionRef.current, cityName);
        if (!cancelled) {
          setSuggestions(found);
          setActive(-1);
        }
      } catch {
        // Maps unavailable: the field keeps working as plain text
        if (!cancelled) setSuggestions([]);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, cityName]);

  /** Fills the field from a suggestion and pins it on the map. */
  async function pick(suggestion: AddressSuggestion) {
    setSuggestions([]);
    try {
      const resolved = await resolveAddress(suggestion);
      pickedRef.current = true;
      onChange(resolved.street);
      setPosition(resolved.location);
    } catch {
      pickedRef.current = true;
      onChange(suggestion.main);
    }
    // A pick ends the billing session; the next search starts a new one
    sessionRef.current = null;
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (suggestions.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(suggestions[active]);
    } else if (e.key === "Escape") {
      setSuggestions([]);
    }
  }

  const open = suggestions.length > 0;

  return (
    <div>
      <div className="relative">
        <Input
          id={id}
          value={value}
          maxLength={200}
          autoComplete="off"
          placeholder="רחוב ומספר"
          onChange={(e) => {
            onChange(e.target.value);
            setPosition(null);
            if (e.target.value.trim().length < MIN_CHARS) setSuggestions([]);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setSuggestions([]), 150)}
          role={GOOGLE_MAPS_API_KEY ? "combobox" : undefined}
          aria-autocomplete={GOOGLE_MAPS_API_KEY ? "list" : undefined}
          aria-expanded={GOOGLE_MAPS_API_KEY ? open : undefined}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-required
        />
        {open && (
          <ul
            id={listId}
            role="listbox"
            className="absolute start-0 top-full z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 text-start shadow-xl"
          >
            {suggestions.map((s, i) => (
              <li
                key={`${s.main}-${s.secondary}-${i}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // mousedown, not click: it fires before the input's blur closes the list
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(s);
                }}
                className={`cursor-pointer px-4 py-2.5 ${i === active ? "bg-brand-50" : "hover:bg-slate-50"}`}
              >
                <span className="block text-[15px] text-slate-900">{s.main}</span>
                {s.secondary && <span className="block text-xs text-slate-500">{s.secondary}</span>}
              </li>
            ))}
            {/* Required by Google's terms when Places results are shown without a Google map */}
            <li aria-hidden="true" dir="ltr" className="px-4 pt-1 text-left text-[11px] text-slate-400">
              powered by Google
            </li>
          </ul>
        )}
      </div>
      {position && <AddressMapPreview position={position} />}
    </div>
  );
}
