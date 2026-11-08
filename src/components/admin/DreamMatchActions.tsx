"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { emailDreamMatches, markDreamMatchesSent } from "@/actions/dreamAdmin";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { dreamMatchesWhatsapp } from "@/lib/dreamWhatsapp";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";

export type DreamMatchItem = ListingPathData & { title: string; price: string | null; sent: boolean };

/**
 * The listings that fit one dream business: pick some and send them to the buyer
 * by email or WhatsApp, as with a lead. Unsent listings start picked.
 */
export function DreamMatchActions({
  searchId,
  buyer,
  matches,
}: {
  searchId: string;
  buyer: { fullName: string; phone: string | null };
  matches: DreamMatchItem[];
}) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(matches.filter((m) => !m.sent).map((m) => m.id)));
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();

  if (matches.length === 0) {
    return <p className="text-sm text-slate-500">אין כרגע באתר עסקים שמתאימים לבקשה הזו.</p>;
  }

  const chosen = matches.filter((m) => picked.has(m.id));
  const whatsapp = buyer.phone ? dreamMatchesWhatsapp({ phone: buyer.phone, buyerName: buyer.fullName, listings: chosen }) : null;

  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function run(action: () => ReturnType<typeof emailDreamMatches>, done: string) {
    setStatus(null);
    startTransition(async () => {
      const result = await action();
      setStatus(result.success ? { text: result.warning ?? done, error: !!result.warning } : { text: result.error, error: true });
    });
  }

  const ids = chosen.map((m) => m.id);

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {matches.map((m) => (
          <li key={m.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 hover:border-brand-300">
              <input type="checkbox" checked={picked.has(m.id)} onChange={() => toggle(m.id)} className="h-4 w-4 accent-brand-600" />
              <span className="min-w-0 flex-1">
                <Link href={getListingPath(m)} target="_blank" className="block truncate font-semibold text-slate-900 hover:text-brand-700">
                  {m.title}
                </Link>
                <span className="block text-xs text-slate-500">
                  {m.city.name} · {formatPrice(m.price)} · מס&apos; {m.listingNumber}
                </span>
              </span>
              {m.sent && <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">נשלח</span>}
            </label>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => run(() => emailDreamMatches(searchId, ids), "נשלח במייל")} loading={isPending} disabled={ids.length === 0}>
          שליחה במייל ({ids.length})
        </Button>
        {whatsapp ? (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => run(() => markDreamMatchesSent(searchId, ids), "נפתח בוואטסאפ וסומן כנשלח")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            שליחה בוואטסאפ ({ids.length})
          </a>
        ) : (
          <span className="text-xs text-slate-500">{buyer.phone ? (ids.length === 0 ? "בחרו עסקים לשליחה" : "המספר לא יכול לקבל וואטסאפ") : "אין טלפון למשתמש, אפשר לשלוח רק במייל"}</span>
        )}
      </div>
      {status && (
        <p role="status" className={`text-sm font-medium ${status.error ? "text-red-700" : "text-emerald-700"}`}>
          {status.text}
        </p>
      )}
    </div>
  );
}
