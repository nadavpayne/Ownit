"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setListingStatus } from "@/actions/adminListing";
import { Button } from "@/components/ui/Button";

/**
 * Admin, on a live or sold listing: move it to "נמכר" (the sold section), or back to live.
 * Asks once before marking it sold.
 */
export function SoldToggleButton({ businessId, isSold }: { businessId: string; isSold: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Sets the new status, then reloads the page data. */
  function apply() {
    setError(null);
    startTransition(async () => {
      const result = await setListingStatus(businessId, isSold ? "PUBLISHED" : "SOLD");
      if (!result.success) {
        setError(result.error);
        return;
      }
      setConfirming(false);
      router.refresh();
    });
  }

  return (
    <div>
      {isSold ? (
        <Button variant="outline" loading={isPending} onClick={apply}>
          {isPending ? "מחזיר..." : "החזרה לפעיל"}
        </Button>
      ) : confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-800">להעביר לנמכרו?</span>
          <Button loading={isPending} onClick={apply}>
            {isPending ? "מעדכן..." : "כן, נמכר"}
          </Button>
          <Button variant="ghost" disabled={isPending} onClick={() => setConfirming(false)}>
            ביטול
          </Button>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setConfirming(true)}>
          סמן כנמכר
        </Button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
