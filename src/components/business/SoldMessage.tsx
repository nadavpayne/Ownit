"use client";

import { useState } from "react";

const WHATSAPP_FONT = '"Segoe UI", "Helvetica Neue", Helvetica, "Lucida Grande", Arial, sans-serif';

/** A small chevron: down (to close) or up (to open). */
function Chevron({ up }: { up: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className={`h-4 w-4 transition-transform ${up ? "rotate-180" : ""}`}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/**
 * The seller's message over the sold card's photo, as it looks in WhatsApp: a white incoming
 * bubble on the chat's beige, WhatsApp's font and colours, and the time it was sent. A small
 * arrow folds it away (leaving a pill to bring it back). It starts folded, and when open it never
 * grows past the photo (a long message scrolls inside it).
 */
export function SoldMessage({ text, time }: { text: string; time: string | null }) {
  // Folded by default: the photo shows whole, and the pill invites a tap
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#efeae2] px-3 py-1.5 text-xs font-semibold text-[#54656f] shadow-md"
      >
        הודעה מהמוכר
        <Chevron up />
      </button>
    );
  }
  return (
    <figure className="absolute inset-x-2 bottom-2 max-h-[calc(100%-1rem)] overflow-y-auto rounded-xl bg-[#efeae2] p-2 shadow-md sm:inset-x-3 sm:bottom-3 sm:max-h-[calc(100%-1.5rem)] sm:p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2">
        {/* Phones: the short title, so it stays on one line on the narrow card */}
        <figcaption className="text-[11px] font-semibold text-[#54656f] sm:text-xs">הודעה מהמוכר<span className="hidden sm:inline">, אחרי המכירה</span></figcaption>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-expanded
          aria-label="הסתרת ההודעה"
          className="-m-1 rounded-full p-1 text-[#54656f] hover:bg-black/5"
        >
          <Chevron up={false} />
        </button>
      </div>
      <blockquote
        className="max-w-full whitespace-pre-line rounded-[7.5px] bg-white px-[7px] pb-[4px] pt-[5px] text-[12px] leading-[16px] text-[#111b21] sm:max-w-[94%] sm:px-[9px] sm:pb-[6px] sm:pt-[6px] sm:text-[14.2px] sm:leading-[19px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]"
        style={{ fontFamily: WHATSAPP_FONT }}
      >
        {text}
        {time && (
          <span className="mt-0.5 block text-left text-[10px] leading-[13px] text-[#667781] sm:text-[11px] sm:leading-[15px]" dir="ltr">
            {time}
          </span>
        )}
      </blockquote>
    </figure>
  );
}
