"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSavedSearch } from "@/actions/savedSearches";

export function DeleteSavedSearchButton({ id }: { id: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await deleteSavedSearch(id);
          router.refresh();
        })
      }
      className="text-sm font-medium text-slate-500 hover:text-red-600"
    >
      מחיקה
    </button>
  );
}
