"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setVerificationBadge } from "@/actions/moderation";
import { Button } from "@/components/ui/Button";

const STATUS_TEXT: Record<string, string> = {
  VERIFIED: "תג מחזור מאומת מוצג על המודעה",
  REJECTED: "המודעה מוצגת בלי תג מחזור מאומת",
  PENDING: "טרם הוחלט: ההחלטה על התג נעשית יחד עם אישור הפרסום",
  NONE: "טרם הוחלט",
};

/**
 * Admin only: the listing's verification documents and its "מחזור מאומת" badge.
 * While the listing awaits approval the badge is decided by the approval buttons;
 * after that it can be changed here at any time.
 */
export function VerificationBadgeControl({
  businessId,
  verificationStatus,
  awaitingApproval,
  documents,
}: {
  businessId: string;
  verificationStatus: string;
  awaitingApproval: boolean;
  documents: { id: string; fileName: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const isVerified = verificationStatus === "VERIFIED";

  function update(verified: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await setVerificationBadge(businessId, verified);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-slate-700">
      <p className="font-bold text-slate-900">אימות מחזור (גלוי לאדמין בלבד)</p>
      <p className="mt-1">מסמכים שהועלו ({documents.length}):</p>
      <ul className="mt-0.5 flex flex-col gap-0.5">
        {documents.map((doc) => (
          <li key={doc.id}>
            <a
              href={`/api/verification-documents/${doc.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-700 underline hover:text-brand-800"
              dir="auto"
            >
              {doc.fileName}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 font-semibold">{STATUS_TEXT[verificationStatus] ?? verificationStatus}</p>
      {!awaitingApproval && (
        <div className="mt-3">
          {isVerified ? (
            <Button variant="outline" disabled={isPending} onClick={() => update(false)}>
              הסרת תג מחזור מאומת
            </Button>
          ) : (
            <Button disabled={isPending} onClick={() => update(true)}>
              הענקת תג מחזור מאומת
            </Button>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    </div>
  );
}
