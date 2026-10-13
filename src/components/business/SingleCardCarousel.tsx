"use client";

import { Children, useRef, useState, type ReactNode } from "react";

// Dot size + gap in px; the orange indicator slides by this much per card.
const DOT = 8;
const GAP = 8;

/**
 * Phones: one full-width card at a time. Swipe to move; outlined dots show how
 * many cards there are, and an orange dot slides along with the swipe.
 * sm and up: a plain grid (two columns, four from lg), with the dots hidden.
 */
export function SingleCardCarousel({ children, label }: { children: ReactNode; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  // Fractional card position, e.g. 1.4 while swiping from the 2nd card to the 3rd
  const [progress, setProgress] = useState(0);
  const slides = Children.toArray(children);
  const index = Math.round(progress);

  function onScroll() {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    // In RTL, scrollLeft runs from 0 down to negative values
    setProgress(Math.min(slides.length - 1, Math.abs(el.scrollLeft) / el.clientWidth));
  }

  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: sign * i * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={onScroll}
        role="region"
        aria-label={label}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            className="grid w-full shrink-0 snap-center px-0.5 py-1 sm:w-auto sm:p-0"
            aria-roledescription="slide"
            aria-label={`${i + 1} מתוך ${slides.length}`}
          >
            {slide}
          </div>
        ))}
      </div>

      {slides.length > 1 && (
        <div className="mt-4 flex justify-center sm:hidden">
          <div className="relative flex" style={{ gap: GAP }}>
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`מעבר לעסק ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className="rounded-full border-[1.5px] border-slate-400"
                style={{ width: DOT, height: DOT }}
              />
            ))}
            {/* Logical inset, so it slides the right way in RTL */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 rounded-full bg-brand-600"
              style={{ width: DOT, height: DOT, insetInlineStart: progress * (DOT + GAP) }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
