"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { sendContactMessage } from "@/actions/interactions";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";

export function ContactSellerForm({ businessId }: { businessId: string }) {
  const { status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (status !== "authenticated") {
    return (
      <Button onClick={() => router.push("/login")}>צור קשר עם המוכר</Button>
    );
  }

  if (sent) {
    return (
      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
        ההודעה נשלחה למוכר בהצלחה!
      </p>
    );
  }

  if (!open) {
    return <Button onClick={() => setOpen(true)}>צור קשר עם המוכר</Button>;
  }

  return (
    <form
      action={(formData) =>
        startTransition(async () => {
          const result = await sendContactMessage(businessId, formData);
          if (result.success) setSent(true);
          else setError(result.error);
        })
      }
      className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4"
    >
      <Textarea
        name="message"
        required
        rows={4}
        placeholder="כתבו כאן הודעה למוכר..."
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={isPending}>
        {isPending ? "שולח..." : "שליחת הודעה"}
      </Button>
    </form>
  );
}
