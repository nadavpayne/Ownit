"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Card carousel (one row on phones, `rows` from tablet up) that moves a page at a time with the side arrows.
 * There's no scrollbar or free scrolling (overflow is hidden; the arrows scroll
 * programmatically). Works in RTL: "next" moves toward the end of the row.
 */
export function BusinessCarousel({
  children,
  label,
  rows = 2,
}: {
  children: ReactNode;
  label: string;
  rows?: 1 | 2;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  function updateEdges() {
    const el = trackRef.current;
    if (!el) return;
    // In RTL, scrollLeft runs from 0 down to negative values
    const offset = Math.abs(el.scrollLeft);
    setAtStart(offset < 4);
    setAtEnd(offset + el.clientWidth >= el.scrollWidth - 4);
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
    const columnStep = first.getBoundingClientRect().width + gap;
    const perPage = Math.max(1, Math.round((el.clientWidth - padding + gap) / columnStep));
    const sign = (direction === "next" ? 1 : -1) * (style.direction === "rtl" ? -1 : 1);
    el.scrollBy({ left: sign * perPage * columnStep, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={updateEdges}
        role="region"
        aria-label={label}
        // Phones: one row with the next card peeking in. Tablet and up: `rows` rows.
        className={`-mx-1 grid auto-cols-[85%] grid-flow-col grid-rows-1 gap-5 overflow-x-hidden px-1 py-2 sm:auto-cols-[calc((100%_-_1.25rem)/2)] lg:auto-cols-[calc((100%_-_3.75rem)/4)] ${
          rows === 2 ? "sm:grid-rows-2" : ""
        }`}
      >
        {Children.map(children, (child) => (
          <div className="grid">{child}</div>
        ))}
      </div>

      <ArrowButton side="start" hidden={atStart} onClick={() => scrollByPage("prev")} label="הקודמים" />
      <ArrowButton side="end" hidden={atEnd} onClick={() => scrollByPage("next")} label="הבאים" />
    </div>
  );
}

function ArrowButton({
  side,
  hidden,
  onClick,
  label,
}: {
  side: "start" | "end";
  hidden: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={hidden ? -1 : 0}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-lg transition-opacity hover:text-brand-600 ${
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
