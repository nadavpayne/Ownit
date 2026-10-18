"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setFeatured } from "@/actions/moderation";
import { Button } from "@/components/ui/Button";

/** Admin, on a live listing: put it in the home page's "עסקים נבחרים", or take it out. */
export function FeaturedToggleButton({ businessId, isFeatured }: { businessId: string; isFeatured: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    setError(null);
    startTransition(async () => {
      const result = await setFeatured(businessId, !isFeatured);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div>
      <Button variant={isFeatured ? "outline" : "primary"} disabled={isPending} onClick={toggle}>
        {isPending ? "שומר..." : isFeatured ? "הסר מעסקים נבחרים" : "העבר עסק לעסקים נבחרים"}
      </Button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
