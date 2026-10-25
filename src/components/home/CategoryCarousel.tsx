"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { browsePath } from "@/lib/seo/slugs";

/**
 * One scrollable row of category pills on every screen size.
 * Phones: swipe; every pill is at least 1/2.5 of the screen wide, so the third one is always cut
 * off — the hint there's more to scroll. From sm up a mouse can't swipe, so there are arrow
 * buttons at the row's edges and the mouse wheel scrolls the row sideways while over it.
 * Below the row, a small line of our own shows how far it's scrolled (browsers' scrollbars are
 * hidden or overlay-only on phones, so they can't be relied on).
 */
export function CategoryCarousel({
  groups,
}: {
  groups: { id: string; name: string; slug: string }[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  // Visible share of the row and how far it's scrolled, both 0–1
  const [view, setView] = useState({ ratio: 1, progress: 0 });

  function update() {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setView({
      ratio: el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1,
      // In RTL, scrollLeft runs from 0 down to negative values
      progress: max > 0 ? Math.min(1, Math.abs(el.scrollLeft) / max) : 0,
    });
  }

  useEffect(() => {
    update();
    window.addEventListener("resize", update);

    // Vertical wheel over the row scrolls it sideways — until it reaches an end, then the page scrolls on
    const el = trackRef.current;
    const onWheel = (e: WheelEvent) => {
      if (!el || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      const forward = e.deltaY > 0;
      if ((forward && pos >= max - 1) || (!forward && pos <= 0)) return;
      e.preventDefault();
      el.scrollLeft -= e.deltaY; // RTL: moving forward means a more negative scrollLeft
    };
    el?.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      window.removeEventListener("resize", update);
      el?.removeEventListener("wheel", onWheel);
    };
  }, []);

  function scrollByPage(direction: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    // direction 1 = forward (towards the left in RTL)
    el.scrollBy({ left: -direction * el.clientWidth * 0.8, behavior: "smooth" });
  }

  const scrollable = view.ratio < 0.99;

  return (
    <div>
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={update}
          className="-mx-4 flex gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {groups.map((group) => (
            <Link
              key={group.id}
              href={browsePath({ category: group.slug })}
              className="flex min-w-[calc((100vw-2.5rem)/2.5)] shrink-0 items-center justify-center rounded-full border border-brand-500 bg-white px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 sm:min-w-0"
            >
              {group.name}
            </Link>
          ))}
        </div>

        {scrollable && view.progress > 0.01 && (
          <ArrowButton side="right" label="קטגוריות קודמות" onClick={() => scrollByPage(-1)} />
        )}
        {scrollable && view.progress < 0.99 && (
          <ArrowButton side="left" label="קטגוריות נוספות" onClick={() => scrollByPage(1)} />
        )}
      </div>

      {scrollable && (
        <div aria-hidden="true" className="relative mx-auto mt-3 h-1 w-20 overflow-hidden rounded-full bg-slate-200">
          <div
            className="absolute inset-y-0 rounded-full bg-brand-500"
            style={{ width: `${view.ratio * 100}%`, right: `${view.progress * (1 - view.ratio) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}

/** Desktop-only round arrow over the row's edge, on a white fade so pills don't show through. */
function ArrowButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 hidden items-center sm:flex ${
        side === "left" ? "left-0 bg-gradient-to-r pe-8" : "right-0 bg-gradient-to-l ps-8"
      } from-white via-white/90 to-transparent`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition-colors hover:border-brand-500 hover:text-brand-600"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          {side === "left" ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 18l6-6-6-6" />}
        </svg>
      </button>
    </div>
  );
}
