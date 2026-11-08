"use client";

import { useEffect, useRef, useState } from "react";
import { fieldBaseClass } from "@/components/ui/Field";

type Option = { value: string; label: string };

/** "All" when nothing is picked, the label when one is, "first + N more" beyond that. */
function summary(values: string[], options: Option[], allLabel: string) {
  const picked = options.filter((o) => values.includes(o.value));
  if (picked.length === 0) return allLabel;
  if (picked.length === 1) return picked[0].label;
  return `${picked[0].label} ועוד ${picked.length - 1}`;
}

/**
 * A select-looking button that opens a checklist, so several options can be ticked.
 * Nothing ticked means "all" (`allLabel`). Closes on an outside click or Escape.
 */
export function MultiSelect({
  id,
  options,
  values,
  onChange,
  allLabel,
}: {
  id: string;
  options: Option[];
  values: string[];
  onChange: (values: string[]) => void;
  allLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (value: string) => onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  return (
    <div ref={ref} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${fieldBaseClass} flex items-center justify-between gap-2 text-right`}
      >
        <span className="truncate">{summary(values, options, allLabel)}</span>
        <svg viewBox="0 0 20 20" fill="currentColor" className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
        </svg>
      </button>

      {open && (
        <div role="listbox" aria-multiselectable="true" className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <label className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50">
            <input type="checkbox" checked={values.length === 0} onChange={() => onChange([])} className="h-5 w-5 accent-brand-600" />
            <span className="font-medium text-slate-900">{allLabel}</span>
          </label>
          {options.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50">
              <input type="checkbox" checked={values.includes(o.value)} onChange={() => toggle(o.value)} className="h-5 w-5 accent-brand-600" />
              <span className="text-slate-800">{o.label}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
