"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { saveSearch } from "@/actions/savedSearches";
import { trackMetaEvent } from "@/lib/metaPixel";

// Small enough to share the results bar with the count and the sort on phones
const LINK =
  "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:text-slate-500 disabled:hover:bg-transparent";

function BellIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function SaveSearchButton({
  filters,
}: {
  filters: {
    cityId?: string;
    categoryId?: string;
    groupId?: string;
    type?: string;
    priceRange?: string;
  };
}) {
  const { status } = useSession();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (status !== "authenticated") {
    return (
      <button type="button" className={LINK} onClick={() => router.push("/login")}>
        <BellIcon />
        שמירת חיפוש
      </button>
    );
  }

  return (
    <button
      type="button"
      className={LINK}
      disabled={isPending || saved}
      onClick={() =>
        startTransition(async () => {
          const formData = new FormData();
          if (filters.cityId) formData.set("cityId", filters.cityId);
          if (filters.categoryId) formData.set("categoryId", filters.categoryId);
          if (filters.groupId) formData.set("groupId", filters.groupId);
          if (filters.type) formData.set("type", filters.type);
          if (filters.priceRange) formData.set("priceRange", filters.priceRange);
          const result = await saveSearch(formData);
          if (result.success) {
            trackMetaEvent("Subscribe");
            setSaved(true);
          }
        })
      }
    >
      {saved ? (
        "✓ החיפוש נשמר"
      ) : (
        <>
          <BellIcon />
          שמירת חיפוש
        </>
      )}
    </button>
  );
}
