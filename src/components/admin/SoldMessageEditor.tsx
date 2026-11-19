"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setSoldMessage } from "@/actions/adminListing";
import { Button } from "@/components/ui/Button";
import { SOLD_MESSAGE_MAX } from "@/lib/soldStory";

/** "2026-11-19T14:32" in this browser's time, for a datetime-local input. */
function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Admin, on a sold listing: paste the seller's WhatsApp message (exactly as sent, with their OK)
 * and the time they sent it; it shows as a chat bubble on the sold card. Empty text removes it.
 */
export function SoldMessageEditor({ businessId, message, sentAt }: { businessId: string; message: string | null; sentAt: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(message ?? "");
  const [when, setWhen] = useState(() => toLocalInput(sentAt ? new Date(sentAt) : new Date()));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /** Saves the message; the time is converted from this browser's clock, not the server's. */
  function save() {
    setError(null);
    startTransition(async () => {
      const result = await setSoldMessage(businessId, text, new Date(when).toISOString());
      if (!result.success) return setError(result.error);
      setOpen(false);
      router.refresh();
    });
  }

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        {message ? "עריכת הודעת המוכר" : "הוספת הודעה מהמוכר"}
      </Button>
    );
  }
  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white p-4">
      <label htmlFor="sold-message" className="text-sm font-semibold text-slate-800">
        ההודעה מהוואטסאפ, בדיוק כפי שנשלחה (רק באישור המוכר)
      </label>
      <textarea
        id="sold-message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={SOLD_MESSAGE_MAX}
        rows={3}
        className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-base md:text-sm"
        placeholder="היי! רק רציתי להגיד תודה, סגרנו היום על העסק"
      />
      <div className="mt-1 text-xs text-slate-500">
        {text.trim().length}/{SOLD_MESSAGE_MAX} · בלי שם מלא, טלפון או פרטים אישיים. השארת השדה ריק מסירה את ההודעה.
      </div>
      <label htmlFor="sold-message-at" className="mt-3 block text-sm font-semibold text-slate-800">
        מתי נשלחה
      </label>
      <input
        id="sold-message-at"
        type="datetime-local"
        value={when}
        onChange={(e) => setWhen(e.target.value)}
        className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-base md:text-sm"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button loading={isPending} onClick={save}>{isPending ? "שומר..." : "שמירה"}</Button>
        <Button variant="ghost" disabled={isPending} onClick={() => setOpen(false)}>ביטול</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
