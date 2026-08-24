"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { moderateBusiness } from "@/actions/moderation";
import { Button } from "@/components/ui/Button";

export function ModerationActions({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex gap-3">
      <Button
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            await moderateBusiness(businessId, "approve");
            router.refresh();
          })
        }
      >
        אישור פרסום
      </Button>
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            await moderateBusiness(businessId, "reject");
            router.refresh();
          })
        }
      >
        דחייה
      </Button>
    </div>
  );
}
