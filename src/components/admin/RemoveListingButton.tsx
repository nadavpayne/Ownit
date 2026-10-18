"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { moderateBusiness } from "@/actions/moderation";
import { Button } from "@/components/ui/Button";

/**
 * Admin, on a live (or sold) listing: take it off the site. It becomes "rejected",
 * so it can be approved again later from the same page.
 */
export function RemoveListingButton({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await moderateBusiness(businessId, "reject");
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
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-red-800">להסיר את המודעה מהאתר?</span>
          <Button variant="danger" disabled={isPending} onClick={remove}>
            {isPending ? "מסיר..." : "כן, להסיר"}
          </Button>
          <Button variant="ghost" disabled={isPending} onClick={() => setConfirming(false)}>
            ביטול
          </Button>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setConfirming(true)}>
          הסרה מהאתר
        </Button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
