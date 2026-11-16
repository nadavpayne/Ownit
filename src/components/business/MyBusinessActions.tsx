"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteBusiness, setBusinessSold } from "@/actions/myBusinesses";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/Field";

/** The buttons under each listing on /my-businesses. */
export function MyBusinessActions({
  businessId,
  listingPath,
  title,
  status,
}: {
  businessId: string;
  listingPath: string;
  title: string;
  status: "PENDING" | "PUBLISHED" | "REJECTED" | "SOLD";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingSold, setConfirmingSold] = useState(false);

  function run(action: () => Promise<{ success: true } | { success: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.success) {
        setError(result.error);
        return;
      }
      setConfirmingDelete(false);
      setConfirmingSold(false);
      router.refresh();
    });
  }

  if (confirmingSold) {
    return (
      <div role="alertdialog" aria-label={`${title} נמכר`} className="rounded-xl bg-emerald-50 p-4">
        <p className="text-sm font-semibold text-emerald-900">מזל טוב! לסמן את &quot;{title}&quot; כנמכר?</p>
        <p className="mt-1 text-sm text-slate-700">
          העסק יעבור לרשימת &quot;עסקים שנמכרו לאחרונה&quot; באתר. התשלום על 4 חודשי הפרסום נשאר בתוקף ואינו מוחזר, גם אם
          העסק נמכר לפני סוף התקופה.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button loading={isPending} onClick={() => run(() => setBusinessSold(businessId, true))}>
            {isPending ? "שומר..." : "כן, העסק נמכר"}
          </Button>
          <Button variant="ghost" disabled={isPending} onClick={() => setConfirmingSold(false)}>
            ביטול
          </Button>
        </div>
        <ErrorText>{error}</ErrorText>
      </div>
    );
  }

  if (confirmingDelete) {
    return (
      <div role="alertdialog" aria-label={`מחיקת ${title}`} className="rounded-xl bg-red-50 p-4">
        <p className="text-sm font-semibold text-red-800">למחוק את &quot;{title}&quot;?</p>
        <p className="mt-1 text-sm text-slate-700">המודעה תוסר מהאתר יחד עם התמונות והמסמכים. אי אפשר לבטל את המחיקה.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="danger" loading={isPending} onClick={() => run(() => deleteBusiness(businessId))}>
            {isPending ? "מוחק..." : "כן, למחוק"}
          </Button>
          <Button variant="ghost" disabled={isPending} onClick={() => setConfirmingDelete(false)}>
            ביטול
          </Button>
        </div>
        <ErrorText>{error}</ErrorText>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/my-businesses/${businessId}/edit`}
          className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          עריכת המודעה
        </Link>
        <Link
          href={listingPath}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          צפייה במודעה
        </Link>
        {status === "PUBLISHED" && (
          <Button variant="outline" className="py-2.5" disabled={isPending} onClick={() => setConfirmingSold(true)}>
            העסק נמכר
          </Button>
        )}
        {status === "SOLD" && (
          <Button variant="outline" className="py-2.5" loading={isPending} onClick={() => run(() => setBusinessSold(businessId, false))}>
            {isPending ? "שומר..." : "החזרה למכירה"}
          </Button>
        )}
        <button
          type="button"
          disabled={isPending}
          onClick={() => setConfirmingDelete(true)}
          className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          מחיקה
        </button>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
