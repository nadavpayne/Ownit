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
 * arrow folds it away (leaving a pill to bring it back), so the photo can be seen whole.
 */
export function SoldMessage({ text, time }: { text: string; time: string | null }) {
  const [open, setOpen] = useState(true);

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
    <figure className="absolute inset-x-3 bottom-3 rounded-xl bg-[#efeae2] p-3 shadow-md">
      <div className="mb-2 flex items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold text-[#54656f]">הודעה מהמוכר, אחרי המכירה</figcaption>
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
        className="max-w-[94%] whitespace-pre-line rounded-[7.5px] bg-white px-[9px] pb-[6px] pt-[6px] text-[14.2px] leading-[19px] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]"
        style={{ fontFamily: WHATSAPP_FONT }}
      >
        {text}
        {time && (
          <span className="mt-0.5 block text-left text-[11px] leading-[15px] text-[#667781]" dir="ltr">
            {time}
          </span>
        )}
      </blockquote>
    </figure>
  );
}
