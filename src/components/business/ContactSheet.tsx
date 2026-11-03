"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A sheet that slides up from the bottom with the inquiry form, named by `title` for screen readers.
 * It is a native modal <dialog>, so the
 * browser keeps focus inside it, closes it on Escape, returns focus afterwards and draws it above
 * everything else on the page. A tap outside the sheet closes it too, and the page behind doesn't scroll.
 */
export function ContactSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    dialog.showModal();
    const scroll = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = scroll;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      // The dialog itself is only hit outside the panel below: on its backdrop
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none bg-transparent p-0 backdrop:bg-navy-900/45 lg:hidden"
    >
      <div className="max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-white px-4.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-10px_40px_rgb(0_0_0/0.25)]">
        <div aria-hidden="true" className="mx-auto mb-3.5 h-1.5 w-11 rounded-full bg-slate-300" />
        {/* The form brings its own heading, so the sheet's top row only says which listing this is */}
        <div className="mb-1 flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-500">{subtitle}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
              <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
