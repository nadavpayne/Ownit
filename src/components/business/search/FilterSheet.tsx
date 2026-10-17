"use client";

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { PillGroup, type Option } from "@/components/business/search/FilterOptions";
import { countSearchResults } from "@/actions/businessSearch";
import { clearFilters, toParamsRecord, type SearchState } from "@/lib/businessSearch";
import { PRICE_RANGES } from "@/lib/priceRanges";
import { PROFIT_RANGES } from "@/lib/profitRanges";

const COUNT_DELAY_MS = 250;
// A downward swipe past this many pixels closes the sheet
const SWIPE_CLOSE_PX = 100;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])';

function resultsLabel(count: number) {
  if (count === 0) return "אין עסקים מתאימים";
  if (count === 1) return "הצגת עסק אחד";
  return `הצגת ${count} עסקים`;
}

/**
 * Phones only: the filters in a bottom sheet. Changes stay a draft until
 * "הצגת N עסקים"; closing any other way (✕, Esc, backdrop, swipe down) drops them.
 */
export function FilterSheet({
  initial,
  initialCount,
  cities,
  groupOptions,
  onApply,
  onClose,
  returnFocusRef,
}: {
  initial: SearchState;
  initialCount: number;
  cities: { id: string; name: string }[];
  groupOptions: Option[];
  onApply: (next: SearchState) => void;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const [draft, setDraft] = useState(initial);
  const [count, setCount] = useState(initialCount);
  const [counting, setCounting] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const countTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const countRequest = useRef(0);
  const dragStartY = useRef(0);
  const titleId = useId();
  // The mount effect below must run once, whatever callback the parent passes
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  function update(next: SearchState) {
    setDraft(next);
    setCounting(true);
    clearTimeout(countTimer.current);
    countTimer.current = setTimeout(async () => {
      // Only the latest request may set the count
      const request = ++countRequest.current;
      try {
        const result = await countSearchResults(toParamsRecord(next));
        if (request === countRequest.current) setCount(result);
      } finally {
        if (request === countRequest.current) setCounting(false);
      }
    }, COUNT_DELAY_MS);
  }

  // Lock the page behind, take focus, trap Tab, close on Esc; give focus back on close
  useEffect(() => {
    const panel = panelRef.current;
    const returnTo = returnFocusRef.current;
    const html = document.documentElement;
    const previous = { html: html.style.overflow, body: document.body.style.overflow };
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    panel?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (!panel) return;
      if (e.key === "Escape") {
        // An open location list closes itself first
        if (panel.querySelector('[aria-expanded="true"]')) return;
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (nodes.length === 0) return;
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === firstNode || active === panel)) {
        e.preventDefault();
        lastNode.focus();
      } else if (!e.shiftKey && active === lastNode) {
        e.preventDefault();
        firstNode.focus();
      }
    };
    // Anything that still moves focus outside (e.g. a screen reader) is pulled back
    const onFocusIn = (e: FocusEvent) => {
      if (panel && !panel.contains(e.target as Node)) panel.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      html.style.overflow = previous.html;
      document.body.style.overflow = previous.body;
      clearTimeout(countTimer.current);
      returnTo?.focus();
    };
  }, [returnFocusRef]);

  function onDragStart(e: ReactPointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    dragStartY.current = e.clientY;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onDragMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setDragOffset(Math.max(0, e.clientY - dragStartY.current));
  }

  function onDragEnd() {
    if (!dragging) return;
    setDragging(false);
    if (dragOffset > SWIPE_CLOSE_PX) onClose();
    else setDragOffset(0);
  }

  const priceOptions: Option[] = [{ value: "", label: "הכול" }, ...PRICE_RANGES];
  const profitOptions: Option[] = [{ value: "", label: "הכול" }, ...PROFIT_RANGES];

  return createPortal(
    <div className="fixed inset-0 z-50 md:hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/50 motion-safe:animate-[fade-in_200ms_ease-out]" onClick={onClose} />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{ transform: dragOffset ? `translateY(${dragOffset}px)` : undefined }}
        className={`absolute inset-x-0 bottom-0 flex h-[85dvh] flex-col rounded-t-3xl bg-white shadow-2xl focus:outline-none motion-safe:animate-[sheet-up_250ms_ease-out] ${
          dragging ? "" : "transition-transform duration-200"
        }`}
      >
        {/* Drag handle + title: swipe down here to close */}
        <div
          className="shrink-0 cursor-grab touch-none select-none border-b border-slate-100 active:cursor-grabbing"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <div aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300" />
          <div className="flex items-center justify-between px-5 pb-3 pt-2">
            <h2 id={titleId} className="text-lg font-extrabold text-slate-900">
              סינון
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגירה בלי להחיל"
              className="-me-2 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 pb-8 pt-5">
          <div>
            <p className="mb-2.5 text-base font-bold text-slate-900">
              מיקום
            </p>
            <LocationPicker
              cities={cities}
              value={{ region: draft.region, cityId: draft.city }}
              onChange={(location) => update({ ...draft, region: location.region, city: location.cityId })}
              allowRegion
              placeholder="כל הארץ"
              clearLabel="כל הארץ"
              fieldName="מיקום"
              placeholderClassName="text-slate-700"
              fieldClassName="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <PillGroup
            legend="תחום"
            options={[{ value: "", label: "כל התחומים" }, ...groupOptions]}
            value={draft.category}
            // A single category from an old link can't be combined with another field
            onChange={(category) => update({ ...draft, category, categoryId: "" })}
          />

          <PillGroup legend="טווח מחיר" options={priceOptions} value={draft.price} onChange={(price) => update({ ...draft, price })} />

          <PillGroup
            legend="רווח חודשי לבעלים"
            hint="מוצגים רק עסקים שפרסמו את הרווח החודשי"
            options={profitOptions}
            value={draft.profit}
            onChange={(profit) => update({ ...draft, profit })}
          />
        </div>

        <div className="flex shrink-0 gap-3 border-t border-slate-200 bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button variant="outline" className="h-12 flex-1" onClick={() => update(clearFilters(draft))}>
            ניקוי
          </Button>
          <Button
            className="h-12 flex-[2] text-base"
            disabled={count === 0}
            aria-busy={counting}
            style={{ opacity: counting ? 0.75 : undefined }}
            onClick={() => onApply(draft)}
          >
            {resultsLabel(count)}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
