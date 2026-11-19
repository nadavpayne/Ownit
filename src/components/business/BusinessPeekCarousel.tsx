"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowButton, columnStep } from "@/components/business/BusinessCarousel";
import { useDragScroll } from "@/components/business/useDragScroll";

/**
 * One free-scrolling row of cards with the next card peeking in, so it's clear there's more:
 * about 1.2 cards on phones, about 2.2 from sm up. Swipe, trackpad, keyboard or mouse drag all
 * scroll it, and from sm up the side arrows move one card at a time.
 * In RTL the first card is the rightmost one and scrollLeft runs from 0 down to negative values.
 */
export function BusinessPeekCarousel({
  children,
  label,
  itemWidth = "w-[85%] sm:w-[45%]",
}: {
  children: ReactNode;
  label: string;
  /** Each card's width as Tailwind classes, phone then sm up */
  itemWidth?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  /** Tracks which ends of the row are reached, for the arrows. */
  function updateEdges() {
    const el = trackRef.current;
    if (!el) return;
    const offset = Math.abs(el.scrollLeft);
    setAtStart(offset < 4);
    setAtEnd(offset + el.clientWidth >= el.scrollWidth - 4);
  }

  /** The index of the card closest to the start of the row. */
  function currentCard() {
    const el = trackRef.current;
    return el ? Math.round(Math.abs(el.scrollLeft) / columnStep(el)) : 0;
  }

  /** Smoothly brings card `index` to the start of the row. */
  function scrollToCard(index: number) {
    const el = trackRef.current;
    if (!el) return;
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: sign * index * columnStep(el), behavior: "smooth" });
  }

  const dragHandlers = useDragScroll(() => scrollToCard(currentCard()));

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, []);

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={updateEdges}
        {...dragHandlers}
        role="region"
        aria-label={label}
        tabIndex={0}
        // Phones: the row runs to the screen's edges, so the next card peeks right up to it
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 py-2 focus-visible:outline-2 focus-visible:outline-brand-600 sm:-mx-1 sm:scroll-px-1 sm:gap-5 sm:px-1"
      >
        {Children.map(children, (child) => (
          <div className={`grid shrink-0 snap-start ${itemWidth}`}>{child}</div>
        ))}
      </div>

      {/* Everything already fits (a short row): no arrows to sit disabled on top of the cards */}
      {!(atStart && atEnd) && (
        <>
          <ArrowButton side="start" disabled={atStart} onClick={() => scrollToCard(currentCard() - 1)} label="הקודמים" />
          <ArrowButton side="end" disabled={atEnd} onClick={() => scrollToCard(currentCard() + 1)} label="הבאים" />
        </>
      )}
    </div>
  );
}
