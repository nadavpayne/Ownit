"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setListingStatus } from "@/actions/adminListing";
import { EditBusinessForm, type AdminValues } from "@/components/business/EditBusinessForm";
import { useToast } from "@/components/ui/useToast";
import { ADMIN_STATUS_OPTIONS } from "@/lib/validations/business";

const OPEN_EVENT = "ownit:edit-listing";

type FormProps = Omit<ComponentProps<typeof EditBusinessForm>, "admin" | "onSaved" | "onCancel" | "onDirtyChange">;

/**
 * Admin tools on a listing page: a floating bar ("ערוך מודעה", quick status,
 * "צפה כמשתמש") and the edit drawer, which keeps the page's URL. Rendered only for
 * admins; every action is checked again on the server.
 */
export function AdminListingEditor({ form, admin }: { form: FormProps; admin: AdminValues }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [isPending, startTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const close = useCallback(
    (force = false) => {
      if (!force && dirty && !window.confirm("יש שינויים שלא נשמרו. לסגור בלי לשמור?")) return;
      setOpen(false);
      setDirty(false);
      triggerRef.current?.focus();
    },
    [dirty]
  );

  // The "עריכה" button in the admin bar opens the same drawer
  useEffect(() => {
    const openDrawer = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, openDrawer);
    return () => window.removeEventListener(OPEN_EVENT, openDrawer);
  }, []);

  useEffect(() => {
    if (!open) return;
    headingRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  function changeStatus(status: (typeof ADMIN_STATUS_OPTIONS)[number]["value"]) {
    startTransition(async () => {
      const result = await setListingStatus(form.businessId, status);
      if (!result.success) {
        toast.show({ text: result.error, tone: "error" });
        return;
      }
      toast.show({ text: "הסטטוס עודכן", tone: "ok" });
      router.refresh();
    });
  }

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-lg backdrop-blur">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          ערוך מודעה
        </button>
        {admin.status === "PENDING" ? (
          <span className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">ממתינה לאישור</span>
        ) : (
          <select
            aria-label="סטטוס המודעה"
            value={admin.status}
            disabled={isPending}
            onChange={(e) => changeStatus(e.target.value as (typeof ADMIN_STATUS_OPTIONS)[number]["value"])}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            {ADMIN_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <Link
          href="?view=visitor"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          צפה כמשתמש
        </Link>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="edit-listing-title">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => close()} aria-hidden="true" />
          <div className="relative flex h-full w-full max-w-2xl flex-col bg-slate-50 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
              <h2 id="edit-listing-title" ref={headingRef} tabIndex={-1} className="text-lg font-extrabold text-slate-900 outline-none">
                עריכת המודעה
              </h2>
              <button
                type="button"
                onClick={() => close()}
                aria-label="סגירת העריכה"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-5 w-5">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pt-5 sm:px-6">
              <EditBusinessForm
                {...form}
                admin={admin}
                onDirtyChange={setDirty}
                onCancel={() => close(true)}
                onSaved={() => {
                  close(true);
                  toast.show({ text: "המודעה נשמרה", tone: "ok" });
                  router.refresh();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {toast.node}
    </>
  );
}

/** A button elsewhere on the page (the admin bar) that opens the edit drawer. */
export function OpenListingEditorButton({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className}>
      {children}
    </button>
  );
}
