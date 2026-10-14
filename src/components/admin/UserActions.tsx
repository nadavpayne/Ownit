"use client";

import { useState, useTransition } from "react";
import { adminDeleteUser } from "@/actions/userAdmin";
import { useToast } from "@/components/ui/useToast";
import { PhoneIcon } from "@/components/admin/ContactIcons";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / blocked clipboard API: copy through a hidden text field
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
}

/** Phone pill on /admin/users: a click copies the number and says so. */
export function CopyPhoneButton({ phone, name }: { phone: string; name: string }) {
  const toast = useToast();
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          const ok = await copyText(phone);
          toast.show(ok ? { text: `המספר ${phone} הועתק`, tone: "ok" } : { text: "ההעתקה נכשלה", tone: "error" });
        }}
        aria-label={`העתקת הטלפון של ${name}`}
        title="לחיצה מעתיקה את המספר"
        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
      >
        <PhoneIcon />
        <span dir="ltr">{phone}</span>
      </button>
      {toast.node}
    </>
  );
}

/** Two-step delete on a user card: "מחיקה", then a confirmation that spells out what goes. */
export function DeleteUserButton({ userId, name, listingCount }: { userId: string; name: string; listingCount: number }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  if (!confirming) {
    return (
      <>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="text-sm font-medium text-slate-400 transition-colors hover:text-red-600"
        >
          מחיקת משתמש
        </button>
        {toast.node}
      </>
    );
  }

  return (
    <div role="alertdialog" aria-label={`מחיקת ${name}`} className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
      <p>
        למחוק את <strong>{name}</strong> לצמיתות?
        {listingCount > 0 && ` יימחקו גם ${listingCount === 1 ? "העסק שפרסם/ה" : `${listingCount} העסקים שפרסם/ה`}, עם התמונות והמסמכים.`}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const result = await adminDeleteUser(userId);
              if (!result.success) {
                toast.show({ text: result.error, tone: "error" });
                setConfirming(false);
              }
              // On success the page re-renders without this card
            })
          }
          className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
        >
          {isPending ? "מוחק..." : "כן, למחוק"}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => setConfirming(false)}
          className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-white"
        >
          ביטול
        </button>
      </div>
      {toast.node}
    </div>
  );
}
