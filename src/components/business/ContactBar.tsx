"use client";

import { useEffect } from "react";
import { useShareListing, type SharedListing } from "@/components/business/ShareButtons";

/**
 * A listing's contact bar on phones: the price, "השאירו פרטים" and share, fixed to the bottom
 * the whole time the page scrolls. It steps aside only while the form is open in the sheet. While it
 * shows, it marks <html data-contact-bar> so the page ends above it and the accessibility button
 * and the cookie banner sit above it.
 */
export function ContactBar({
  priceLabel,
  price,
  share: listing,
  onContact,
  hidden,
}: {
  priceLabel: string;
  price: string;
  share: SharedListing;
  onContact: () => void;
  hidden: boolean;
}) {
  const shown = !hidden;
  const { share, toastNode } = useShareListing(listing);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-contact-bar", shown);
    return () => document.documentElement.removeAttribute("data-contact-bar");
  }, [shown]);

  return (
    <>
      <div
        aria-hidden={!shown}
        inert={!shown}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-3.5 pb-[calc(1.125rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_20px_rgb(15_23_42/0.1)] transition-transform duration-200 motion-reduce:transition-none lg:hidden ${
          shown ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-xs text-slate-500">{priceLabel}</p>
            <p className="truncate text-xl font-extrabold text-brand-700">{price}</p>
          </div>
          <button
            type="button"
            onClick={onContact}
            className="flex h-12 items-center justify-center rounded-xl bg-brand-600 px-5 text-[15px] font-bold text-white active:bg-brand-700"
          >
            השאירו פרטים
          </button>
          <button
            type="button"
            onClick={share}
            aria-label="שיתוף העסק"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-slate-300 text-emerald-700 active:bg-emerald-50"
          >
            <ShareGlyph />
          </button>
        </div>
      </div>
      {toastNode}
    </>
  );
}

/** A box with an arrow out of it, drawn as a vector so it stays sharp at any screen density. */
function ShareGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M8 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" />
    </svg>
  );
}
