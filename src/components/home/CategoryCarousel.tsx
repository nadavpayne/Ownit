"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Phones: one swipeable row that runs to the screen edge. Every pill is at least 1/2.5 of the
 * screen wide, so the third one is always cut off — that's the hint there's more to scroll.
 * Below the row, a small line of our own shows how far it's scrolled (browsers' scrollbars are
 * hidden or overlay-only on phones, so they can't be relied on).
 * From sm up the pills wrap onto several lines instead, since a mouse can't swipe.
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
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={update}
        className="-mx-4 flex gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {groups.map((group) => (
          <Link
            key={group.id}
            href={`/businesses?groupId=${group.id}`}
            className="flex min-w-[calc((100vw-2.5rem)/2.5)] shrink-0 items-center justify-center rounded-full border border-brand-500 bg-white px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 sm:min-w-0"
          >
            {group.name}
          </Link>
        ))}
      </div>

      {view.ratio < 0.99 && (
        <div aria-hidden="true" className="relative mx-auto mt-3 h-1 w-20 overflow-hidden rounded-full bg-slate-200 sm:hidden">
          <div
            className="absolute inset-y-0 rounded-full bg-brand-500"
            style={{ width: `${view.ratio * 100}%`, right: `${view.progress * (1 - view.ratio) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
