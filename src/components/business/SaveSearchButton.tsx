"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { saveSearch } from "@/actions/savedSearches";
import { Button } from "@/components/ui/Button";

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
      <Button variant="outline" onClick={() => router.push("/login")}>
        שמירת חיפוש זה
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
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
          if (result.success) setSaved(true);
        })
      }
    >
      {saved ? "✓ החיפוש נשמר" : "שמירת חיפוש זה"}
    </Button>
  );
}
