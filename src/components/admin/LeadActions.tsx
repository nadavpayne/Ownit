"use client";

import { useEffect, useState, useTransition } from "react";
import { saveLeadNotes, setLeadStatus, suggestListings, type LeadActionResult } from "@/actions/leadAdmin";
import { Button } from "@/components/ui/Button";
import { ErrorText, Select, Textarea } from "@/components/ui/Field";
import { formatDateTime, formatPrice } from "@/lib/format";
import { LEAD_STATUS_LABELS, MANUAL_STATUSES, type LeadStatusValue } from "@/lib/leads";
import { ForwardLeadModal, type ForwardModalProps } from "@/components/admin/ForwardLeadModal";

type SuggestableListing = { id: string; title: string; price: string; city: string };

/** Small confirmation that fades out on its own. */
function useToast() {
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "warn" | "error" } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast ? (
    <div
      role="status"
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-lg ${
        toast.tone === "ok" ? "bg-slate-900" : toast.tone === "warn" ? "bg-amber-600" : "bg-red-600"
      }`}
    >
      {toast.text}
    </div>
  ) : null;
  return { show: setToast, node };
}

export function LeadActions({
  leadId,
  status,
  shareConsent,
  forwardedAt,
  whatsapp,
  forward,
  suggestable,
  alreadySuggested,
}: {
  leadId: string;
  status: LeadStatusValue;
  shareConsent: boolean;
  forwardedAt: string | null;
  whatsapp: string | null;
  /** Everything the forward modal needs; null when the listing was deleted */
  forward: Omit<ForwardModalProps, "leadId" | "isResend" | "onClose" | "onSent"> | null;
  suggestable: SuggestableListing[];
  alreadySuggested: string[];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  const canForward = shareConsent && forward !== null;
  const forwardBlockedReason = !shareConsent
    ? "הקונה לא אישר שהפרטים שלו יועברו לבעל העסק"
    : forward === null
      ? "העסק של הפנייה הזו נמחק"
      : undefined;

  function run(action: () => Promise<LeadActionResult>, done: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.success) {
        toast.show({ text: result.error, tone: "error" });
        return;
      }
      toast.show(result.warning ? { text: result.warning, tone: "warn" } : { text: done, tone: "ok" });
      setSuggestOpen(false);
      setPicked([]);
      // The actions call revalidatePath, so the response already carries the re-rendered page
    });
  }

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  // The dropdown always shows the current status, even ones it can't set (NEW / FORWARDED)
  const statusOptions = (MANUAL_STATUSES as readonly LeadStatusValue[]).includes(status) ? [...MANUAL_STATUSES] : [status, ...MANUAL_STATUSES];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {forwardedAt ? (
            <>
              <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                הועבר ב-{formatDateTime(forwardedAt)}
              </span>
              <span title={forwardBlockedReason}>
                <Button variant="outline" onClick={() => setModalOpen(true)} disabled={!canForward}>
                  שלח שוב
                </Button>
              </span>
            </>
          ) : (
            // Wrapper carries the tooltip: disabled buttons don't get hover events
            <span title={forwardBlockedReason}>
              <Button onClick={() => setModalOpen(true)} disabled={!canForward} aria-describedby={forwardBlockedReason ? "forward-blocked" : undefined}>
                העבר למוכר
              </Button>
            </span>
          )}
          <Button variant="outline" onClick={() => setSuggestOpen((v) => !v)} disabled={isPending || suggestable.length === 0}>
            הצע עסק אחר
          </Button>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-600 px-5 py-3 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
            >
              וואטסאפ לקונה
            </a>
          )}
        </div>
        {forwardBlockedReason && (
          <p id="forward-blocked" className="text-xs font-medium text-amber-700">
            {forwardBlockedReason}, ולכן אי אפשר להעביר את הפנייה.
          </p>
        )}
      </div>

      {suggestOpen && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-800">בחרו עסקים להציע לקונה. הוא יקבל מייל עם הקישורים.</p>
          <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
            {suggestable.map((l) => (
              <li key={l.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white">
                  <input type="checkbox" checked={picked.includes(l.id)} onChange={() => toggle(l.id)} className="h-4 w-4 accent-brand-600" />
                  <span className="font-medium text-slate-900">{l.title}</span>
                  <span className="text-slate-500">
                    · {l.city} · {formatPrice(l.price)}
                  </span>
                  {alreadySuggested.includes(l.id) && <span className="text-xs text-emerald-700">(כבר הוצע)</span>}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button onClick={() => run(() => suggestListings(leadId, picked), "ההצעה נשלחה לקונה")} disabled={isPending || picked.length === 0}>
              {isPending ? "שולח..." : `שליחה לקונה (${picked.length})`}
            </Button>
            <Button variant="ghost" onClick={() => setSuggestOpen(false)} disabled={isPending}>
              ביטול
            </Button>
          </div>
        </div>
      )}

      <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold text-slate-800">
        סטטוס
        <Select
          value={status}
          disabled={isPending}
          onChange={(e) => {
            const next = e.target.value as LeadStatusValue;
            run(() => setLeadStatus(leadId, next), `הסטטוס עודכן: ${LEAD_STATUS_LABELS[next]}`);
          }}
        >
          {statusOptions.map((s) => (
            <option key={s} value={s} disabled={!(MANUAL_STATUSES as readonly string[]).includes(s)}>
              {LEAD_STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
      </label>

      {modalOpen && forward && (
        <ForwardLeadModal
          {...forward}
          leadId={leadId}
          isResend={!!forwardedAt}
          onClose={() => setModalOpen(false)}
          onSent={(message, isWarning) => {
            setModalOpen(false);
            toast.show({ text: message, tone: isWarning ? "warn" : "ok" });
          }}
        />
      )}
      {toast.node}
    </div>
  );
}

export function LeadNotes({ leadId, initialNotes }: { leadId: string; initialNotes: string }) {
  const [notes, setNotes] = useState(initialNotes);
  const [saved, setSaved] = useState(initialNotes);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dirty = notes !== saved;

  return (
    <div className="flex flex-col gap-2">
      <Textarea
        rows={4}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={5000}
        placeholder="הערות לצוות בלבד. הקונה והמוכר לא רואים אותן."
        aria-label="הערות פנימיות"
      />
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={!dirty || isPending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const result = await saveLeadNotes(leadId, notes);
              if (result.success) setSaved(notes);
              else setError(result.error);
            })
          }
        >
          {isPending ? "שומר..." : "שמירת הערות"}
        </Button>
        <span className="text-xs text-slate-500">{dirty ? "יש שינויים שלא נשמרו" : "נשמר"}</span>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
