"use client";

import { useEffect, useId, useRef, useState } from "react";

type Group = { id: string; name: string; categories: { id: string; name: string }[] };

/**
 * Category field picked in two steps, like LocationPicker: first a group
 * (e.g. "מסעדנות"), then a category in it. The result is always one category.
 */
export function CategoryPicker({
  groups,
  value,
  onChange,
  placeholder,
  fieldName,
  fieldClassName,
  id,
}: {
  groups: Group[];
  /** The chosen category id, or "" */
  value: string;
  onChange: (categoryId: string) => void;
  /** Shown in the field while nothing is chosen */
  placeholder: string;
  /** For screen readers: "<fieldName>: <current choice>" */
  fieldName: string;
  fieldClassName: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  // null = choosing a group; set = choosing within that group
  const [browsing, setBrowsing] = useState<Group | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const currentGroup = groups.find((g) => g.categories.some((c) => c.id === value));
  const current = currentGroup?.categories.find((c) => c.id === value);

  function openPanel() {
    // Reopen inside the current group, so changing category is one tap
    setBrowsing(currentGroup ?? null);
    setOpen(true);
  }

  function choose(categoryId: string) {
    onChange(categoryId);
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

  const item =
    "flex w-full items-center justify-between gap-2 px-4 py-2.5 text-start text-base text-slate-800 hover:bg-brand-50 focus:bg-brand-50 focus:outline-none";
  const check = <span aria-hidden="true" className="text-brand-600">✓</span>;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-label={current ? `${fieldName}: ${current.name}` : fieldName}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? setOpen(false) : openPanel())}
        className={`${fieldClassName} flex items-center justify-between gap-2 text-start`}
      >
        <span className={`truncate ${current ? "" : "text-slate-400"}`}>
          {current ? `${currentGroup!.name} · ${current.name}` : placeholder}
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0 text-slate-500">
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
        </svg>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className="absolute start-0 top-full z-30 mt-1 w-full min-w-64 overflow-hidden rounded-xl border border-slate-200 bg-white text-start shadow-xl"
        >
          {browsing === null ? (
            <ul className="max-h-80 overflow-y-auto py-1">
              {groups.map((g) => (
                <li key={g.id}>
                  <button type="button" className={item} onClick={() => setBrowsing(g)}>
                    {g.name}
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
                <span aria-hidden="true">→</span> כל התחומים
              </button>
              <ul className="max-h-64 overflow-y-auto py-1">
                {browsing.categories.map((c) => (
                  <li key={c.id}>
                    <button type="button" className={item} onClick={() => choose(c.id)}>
                      {c.name}
                      {value === c.id && check}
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
