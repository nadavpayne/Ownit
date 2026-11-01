"use client";

import { useState } from "react";

/** Callout beside the empty main-photo slot in the add-business wizard: asks for the best photo first. */
export function MainImageTip() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div role="note" className="relative rounded-xl bg-brand-600 p-4 text-center text-sm font-medium text-white shadow-md sm:w-64">
      {/* Arrow toward the slot: above it on phones, beside it from sm */}
      <span
        aria-hidden="true"
        className="absolute -top-1.5 start-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-brand-600 sm:-start-1.5 sm:top-1/2 sm:translate-x-0 sm:-translate-y-1/2"
      />
      <p>כאן מומלץ להעלות את התמונה הטובה ביותר של העסק. זו התמונה שקונים יראו ראשונה.</p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="mt-3 rounded-lg border border-white px-4 py-1.5 font-semibold transition-colors hover:bg-white hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        מעולה, תודה
      </button>
    </div>
  );
}
