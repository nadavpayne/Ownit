"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { forwardLead } from "@/actions/leadAdmin";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label, Textarea } from "@/components/ui/Field";
import { defaultForwardSubject, sellerForwardedLeadEmail } from "@/lib/leadEmails";
import type { ListingPathData } from "@/lib/seo/slugs";

export type ForwardModalProps = {
  leadId: string;
  listing: ListingPathData & { title: string };
  buyer: { fullName: string; phone: string; email: string; message: string };
  seller: { name: string; email: string | null };
  adminEmail: string | null;
  emailConfigured: boolean;
  isResend: boolean;
  onClose: () => void;
  onSent: (message: string, isWarning: boolean) => void;
};

/**
 * Confirmation step before a lead goes to the seller. The preview is the same
 * HTML the server sends (shared template); the server re-reads the buyer's
 * contact details itself, so only the editable text comes from here.
 */
export function ForwardLeadModal({
  leadId,
  listing,
  buyer,
  seller,
  adminEmail,
  emailConfigured,
  isResend,
  onClose,
  onSent,
}: ForwardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [subject, setSubject] = useState(defaultForwardSubject(listing.title));
  const [message, setMessage] = useState(buyer.message);
  const [includeContact, setIncludeContact] = useState(true);
  const [personalNote, setPersonalNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Native modal dialog: focus trap, Escape and backdrop come with it
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const preview = sellerForwardedLeadEmail({
    listing,
    sellerName: seller.name,
    buyer,
    message,
    includeContact,
    personalNote,
    subject,
  });

  const blocked = !seller.email ? "למוכר אין כתובת מייל, אז אין לאן לשלוח." : !emailConfigured ? "שליחת מיילים לא מוגדרת בשרת (RESEND_API_KEY), אז אי אפשר לשלוח כרגע." : null;

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await forwardLead(leadId, { subject, message, includeContact, personalNote });
      if (!result.success) {
        setError(result.error);
        return;
      }
      onSent(result.warning ?? (isResend ? "המייל נשלח שוב למוכר" : "הפנייה הועברה למוכר"), !!result.warning);
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!isPending) onClose();
      }}
      className="m-auto w-[min(64rem,calc(100vw-2rem))] max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-0 text-right shadow-2xl backdrop:bg-slate-900/50"
      dir="rtl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h2 id={titleId} className="text-lg font-bold text-slate-900">
          {isResend ? "שליחה חוזרת למוכר" : "העברת הפנייה למוכר"}
        </h2>
        <button type="button" onClick={onClose} disabled={isPending} aria-label="סגירה" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">נמען</p>
            {seller.email ? (
              <p className="mt-1 font-medium text-slate-900">
                {seller.name} ·{" "}
                <span dir="ltr" className="break-all">
                  {seller.email}
                </span>
              </p>
            ) : (
              <p className="mt-1 font-medium text-slate-900">{seller.name}</p>
            )}
          </div>

          {blocked && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{blocked}</p>}

          <div>
            <Label htmlFor="fwd-subject">נושא</Label>
            <Input id="fwd-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
            <span>
              <span className="block text-sm font-semibold text-slate-800">כלול פרטי קשר של הקונה</span>
              <span className="block text-xs text-slate-500">
                {includeContact ? "המוכר יקבל טלפון ומייל של הקונה" : "המוכר יקבל רק שם והודעה, ונכתוב שצוות Ownit יחבר ביניהם"}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={includeContact}
              onChange={(e) => setIncludeContact(e.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-200 after:absolute after:top-0.5 after:right-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:-translate-x-5"
            />
          </label>

          <div>
            <Label htmlFor="fwd-message">הודעת הקונה (אפשר לערוך)</Label>
            <Textarea id="fwd-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} placeholder="הקונה לא כתב הודעה" />
          </div>

          <div>
            <Label htmlFor="fwd-note">הערה אישית למוכר</Label>
            <Textarea id="fwd-note" rows={3} value={personalNote} onChange={(e) => setPersonalNote(e.target.value)} maxLength={1000} placeholder="לא חובה. תופיע בראש המייל." />
          </div>

          <p className="text-xs leading-relaxed text-slate-500">
            {adminEmail ? (
              <>
                עותק של המייל יישלח אליך (<span dir="ltr">{adminEmail}</span>), ותשובות של המוכר יגיעו לשם.
              </>
            ) : (
              "ADMIN_EMAIL לא מוגדר בשרת, אז לא יישלח אליך עותק."
            )}
          </p>

          <ErrorText>{error}</ErrorText>

          <div className="flex gap-2">
            <Button onClick={send} loading={isPending} disabled={!!blocked}>
              {isPending ? "שולח..." : isResend ? "שליחה חוזרת" : "שליחה למוכר"}
            </Button>
            <Button variant="ghost" onClick={onClose} disabled={isPending}>
              ביטול
            </Button>
          </div>
        </div>

        <div className="flex flex-col">
          <p className="mb-2 text-xs font-semibold text-slate-500">
            תצוגה מקדימה · <span className="font-normal">{preview.subject}</span>
          </p>
          <iframe
            title="תצוגה מקדימה של המייל"
            srcDoc={preview.html}
            sandbox=""
            className="min-h-[420px] w-full flex-1 rounded-xl border border-slate-200 bg-slate-50"
          />
        </div>
      </div>
    </dialog>
  );
}
