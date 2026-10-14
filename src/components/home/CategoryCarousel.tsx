"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * One swipeable row of category pills. Small arrows show which way there's more to scroll:
 * at first only the left one (RTL: the row continues to the left), the right one appears once
 * the row has moved, and the left one disappears at the far end.
 */
export function CategoryCarousel({
  groups,
}: {
  groups: { id: string; name: string; slug: string }[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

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

  function scrollToward(direction: "next" | "prev") {
    const el = trackRef.current;
    if (!el) return;
    // RTL: "next" is toward the left, i.e. negative scrollLeft
    el.scrollBy({ left: (direction === "next" ? -1 : 1) * el.clientWidth * 0.7, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={updateEdges}
        className="flex gap-3 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {groups.map((group) => (
          <Link
            key={group.id}
            href={`/businesses?groupId=${group.id}`}
            className="flex shrink-0 items-center rounded-full border border-brand-500 bg-white px-5 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50"
          >
            {group.name}
          </Link>
        ))}
      </div>

      <ScrollArrow side="right" hidden={atStart} onClick={() => scrollToward("prev")} label="תחומים קודמים" />
      <ScrollArrow side="left" hidden={atEnd} onClick={() => scrollToward("next")} label="תחומים נוספים" />
    </div>
  );
}

function ScrollArrow({
  side,
  hidden,
  onClick,
  label,
}: {
  side: "left" | "right";
  hidden: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    // A white fade under the arrow so the pill it covers looks like it continues off-screen
    <div
      className={`pointer-events-none absolute inset-y-0 flex w-14 items-center transition-opacity ${
        side === "left"
          ? "left-0 justify-start bg-gradient-to-r from-white via-white/80 to-transparent"
          : "right-0 justify-end bg-gradient-to-l from-white via-white/80 to-transparent"
      } ${hidden ? "opacity-0" : "opacity-100"}`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        tabIndex={hidden ? -1 : 0}
        className={`flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:text-brand-600 ${
          hidden ? "" : "pointer-events-auto"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d={side === "right" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
        </svg>
      </button>
    </div>
  );
}
