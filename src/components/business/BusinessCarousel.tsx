"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

// Dot size + gap in px; the orange indicator slides by this much per card.
const DOT = 8;
const DOT_GAP = 8;

/** Phone card widths that leave about half, or a quarter, of the next card in view. */
const PEEK_COLS = { half: "auto-cols-[64%]", quarter: "auto-cols-[78%]" } as const;

/**
 * Card carousel, rendered once for every screen size (so each listing is in the HTML once):
 * - Phones: one card at a time (or one with the next peeking). Swipe to move; outlined dots show how many cards
 *   there are, and an orange dot slides along with the swipe.
 * - Tablet and up: `rows` rows that move a page at a time with the side arrows. There's no
 *   scrollbar or free scrolling (overflow is hidden; the arrows scroll programmatically).
 * Works in RTL: "next" moves toward the end of the row.
 */
export function BusinessCarousel({
  children,
  label,
  rows = 2,
  phonePeek,
}: {
  children: ReactNode;
  label: string;
  rows?: 1 | 2;
  /** Phones: one card with half or a quarter of the next showing, instead of one full-width card. */
  phonePeek?: keyof typeof PEEK_COLS;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  // Phones: fractional card position, e.g. 1.4 while swiping from the 2nd card to the 3rd
  const [progress, setProgress] = useState(0);
  const count = Children.count(children);

  function updateEdges() {
    const el = trackRef.current;
    if (!el) return;
    // In RTL, scrollLeft runs from 0 down to negative values
    const offset = Math.abs(el.scrollLeft);
    setAtStart(offset < 4);
    const end = offset + el.clientWidth >= el.scrollWidth - 4;
    setAtEnd(end);
    const step = columnStep(el);
    // With a peeking card the track stops short of the last card's own position, so the end lights the last dot
    if (step) setProgress(end ? count - 1 : Math.min(count - 1, offset / step));
  }

  /** Phones: scroll to card i (the dots) */
  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: sign * i * columnStep(el), behavior: "smooth" });
  }

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, []);

  function scrollByPage(direction: "next" | "prev") {
    const el = trackRef.current;
    const first = el?.firstElementChild;
    if (!el || !first) return;
    const style = getComputedStyle(el);
    const gap = parseFloat(style.columnGap) || 0;
    const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    // Move by exactly the number of whole columns that fit on screen
    const step = columnStep(el);
    const perPage = Math.max(1, Math.round((el.clientWidth - padding + gap) / step));
    const sign = (direction === "next" ? 1 : -1) * (style.direction === "rtl" ? -1 : 1);
    el.scrollBy({ left: sign * perPage * step, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={updateEdges}
        role="region"
        aria-label={label}
        // Phones: one swipeable full-width card. Tablet and up: `rows` rows paged by the arrows.
        className={`-mx-1 grid ${phonePeek ? PEEK_COLS[phonePeek] : "auto-cols-[100%]"} grid-flow-col grid-rows-1 gap-3 overflow-x-auto px-1 py-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:snap-none sm:auto-cols-[calc((100%_-_1.25rem)/2)] sm:gap-5 sm:overflow-x-hidden lg:auto-cols-[calc((100%_-_3.75rem)/4)] ${
          rows === 2 ? "sm:grid-rows-2" : ""
        }`}
      >
        {Children.map(children, (child) => (
          <div className={`grid ${phonePeek ? "snap-start" : "snap-center"}`}>{child}</div>
        ))}
      </div>

      {count > 1 && (
        <div className="mt-4 flex justify-center sm:hidden">
          <div className="relative flex" style={{ gap: DOT_GAP }}>
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`מעבר לעסק ${i + 1}`}
                aria-current={i === Math.round(progress) ? "true" : undefined}
                className="rounded-full border-[1.5px] border-slate-400"
                style={{ width: DOT, height: DOT }}
              />
            ))}
            {/* Logical inset, so it slides the right way in RTL */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 rounded-full bg-brand-600"
              style={{ width: DOT, height: DOT, insetInlineStart: progress * (DOT + DOT_GAP) }}
            />
          </div>
        </div>
      )}

      <ArrowButton side="start" hidden={atStart} onClick={() => scrollByPage("prev")} label="הקודמים" />
      <ArrowButton side="end" hidden={atEnd} onClick={() => scrollByPage("next")} label="הבאים" />
    </div>
  );
}

/** Width of one column plus the gap: how far the track moves per card. */
export function columnStep(el: HTMLElement): number {
  const first = el.firstElementChild;
  if (!first) return 0;
  return first.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 0);
}

/** A round side arrow, shown from sm up. `hidden` fades it out; `disabled` keeps it visible but dimmed. */
export function ArrowButton({
  side,
  hidden = false,
  disabled = false,
  onClick,
  label,
}: {
  side: "start" | "end";
  hidden?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={hidden ? -1 : 0}
      disabled={disabled}
      // Phones swipe (and use the dots) instead
      className={`absolute top-1/2 z-10 hidden h-11 w-11 sm:flex -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-lg transition-opacity hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-slate-700 ${
        side === "start" ? "right-1 xl:-right-5" : "left-1 xl:-left-5"
      } ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        {/* RTL: "previous" points right, "next" points left */}
        <path d={side === "start" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
      </svg>
    </button>
  );
}
