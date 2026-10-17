"use client";

import { useEffect, useId, useRef, type ComponentProps } from "react";
import { ValuationCalculator, type CalculatorApplied } from "@/components/calculator/ValuationCalculator";

// Marks the history entry pushed while the dialog is open (same URL, so nothing reloads)
const HISTORY_FLAG = "ownitCalculatorOpen";

type CalculatorProps = ComponentProps<typeof ValuationCalculator>;

/**
 * The valuation calculator over the add-business wizard, so working out a price
 * never leaves the flow. Native modal <dialog>: focus stays inside and Escape closes.
 * A tap outside, ✕, or the browser's back button close it too; closing any of those
 * ways leaves the price as it was. Full screen on phones.
 */
export function CalculatorDialog({
  groups,
  cities,
  comparables,
  prefill,
  onApply,
  onClose,
}: Omit<CalculatorProps, "embedded"> & {
  prefill: NonNullable<CalculatorProps["embedded"]>["prefill"];
  onApply: (applied: CalculatorApplied) => void;
  /** Runs once the dialog is closed, however that happened */
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const pushedRef = useRef(false);
  const closingRef = useRef(false);
  // Escape that closed an open city list shouldn't also close the dialog
  const listWasOpenRef = useRef(false);
  const pressedOnBackdropRef = useRef(false);
  // The mount effect below must run once, whatever callback the parent passes
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // Start on the title: read out first, and no keyboard popping up on phones
    titleRef.current?.focus();

    // The page behind stays where it was
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    // A history entry of our own, so the back button closes the dialog instead of
    // leaving the wizard. Pushed once per opening (effects run twice in dev).
    if (!pushedRef.current) {
      pushedRef.current = true;
      window.history.pushState({ [HISTORY_FLAG]: true }, "");
    }
    const onPopState = () => {
      closingRef.current = true;
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);
      html.style.overflow = previousOverflow;
    };
  }, []);

  /** Every way of closing goes through history, so our entry never lingers. */
  function requestClose() {
    if (closingRef.current) return;
    closingRef.current = true;
    if (window.history.state?.[HISTORY_FLAG]) {
      window.history.back(); // → popstate → onClose
    } else {
      onCloseRef.current();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      dir="rtl"
      onKeyDownCapture={(e) => {
        if (e.key === "Escape") {
          listWasOpenRef.current = !!dialogRef.current?.querySelector('[aria-controls][aria-expanded="true"]');
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (listWasOpenRef.current) {
          listWasOpenRef.current = false;
          return;
        }
        requestClose();
      }}
      // The browser may still close it itself (e.g. repeated Escape); keep React in step
      onClose={requestClose}
      onPointerDown={(e) => {
        pressedOnBackdropRef.current = e.target === dialogRef.current;
      }}
      onClick={(e) => {
        // The content fills the dialog box, so a click on the dialog itself is on the
        // backdrop. Pressing inside and releasing outside (selecting text) doesn't count.
        if (e.target === dialogRef.current && pressedOnBackdropRef.current) requestClose();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-slate-50 p-0 text-right backdrop:bg-slate-900/50 open:flex open:flex-col sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(72rem,calc(100vw-2rem))] sm:rounded-2xl sm:shadow-2xl"
    >
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-white px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-4">
        <div>
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-lg font-extrabold text-slate-900 focus:outline-none">
            מחשבון שווי העסק
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">מלאו את הנתונים, ובחרו מחיר מבוקש למודעה</p>
        </div>
        <button
          type="button"
          onClick={requestClose}
          aria-label="סגירת המחשבון בלי לשנות את המחיר"
          className="-me-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        <ValuationCalculator
          groups={groups}
          cities={cities}
          comparables={comparables}
          embedded={{
            prefill,
            onApply: (applied) => {
              onApply(applied);
              requestClose();
            },
          }}
        />
      </div>
    </dialog>
  );
}
