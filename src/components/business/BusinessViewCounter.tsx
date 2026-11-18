"use client";

import { useEffect, useState } from "react";
import { recordBusinessView } from "@/actions/views";
import type { ViewCounts } from "@/lib/views";
import { trackMetaEvent } from "@/lib/metaPixel";

const viewed = (n: number) => (n === 1 ? "צפה" : "צפו");

/**
 * Records this visit, and for the owner and admins shows "50 צפו בבית העסק הזה החודש, 3 צפו בעסק היום"
 * (from the server's counts, then the updated ones). Visitors see nothing; their visit still counts.
 */
export function BusinessViewCounter({ businessId, initial, visible }: { businessId: string; initial: ViewCounts; visible: boolean }) {
  const [counts, setCounts] = useState(initial);

  useEffect(() => {
    trackMetaEvent("ViewContent", { content_ids: [businessId], content_type: "product" });
    let active = true;
    recordBusinessView(businessId).then(
      (fresh) => {
        if (active) setCounts(fresh);
      },
      () => {}
    );
    return () => {
      active = false;
    };
  }, [businessId]);

  if (!visible || counts.month === 0) return null;

  return (
    <p className="mt-3 flex items-center gap-2 text-sm font-medium text-brand-600">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      <span>
        {counts.month} {viewed(counts.month)} בבית העסק הזה החודש
        {counts.today > 0 && `, ${counts.today} ${viewed(counts.today)} בעסק היום`}
      </span>
    </p>
  );
}
