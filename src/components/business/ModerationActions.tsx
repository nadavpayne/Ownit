"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { moderateBusiness } from "@/actions/moderation";
import { Button } from "@/components/ui/Button";

export function ModerationActions({ businessId, hasDocuments }: { businessId: string; hasDocuments: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(decision: "approve" | "reject", verified?: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await moderateBusiness(businessId, decision, verified);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        {hasDocuments ? (
          <>
            <Button disabled={isPending} onClick={() => run("approve", true)}>
              אישור פרסום + תג מחזור מאומת
            </Button>
            <Button variant="secondary" disabled={isPending} onClick={() => run("approve", false)}>
              אישור פרסום בלי תג
            </Button>
          </>
        ) : (
          <Button disabled={isPending} onClick={() => run("approve")}>
            אישור פרסום
          </Button>
        )}
        <Button variant="outline" disabled={isPending} onClick={() => run("reject")}>
          דחייה
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
