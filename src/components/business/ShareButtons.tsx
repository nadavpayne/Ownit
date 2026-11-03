"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/useToast";
import { PRICE_ON_REQUEST } from "@/lib/format";

type Channel = "whatsapp" | "copy_link" | "web_share";

const noSubscribe = () => () => {};
/** The phone's own share sheet: touch devices with the Web Share API. */
const phoneCanWebShare = () =>
  typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;

/** The listing URL tagged with where it was shared from, so a resulting lead shows that source. */
function sharedUrl(url: string, channel: Channel) {
  const u = new URL(url);
  u.searchParams.set("utm_source", channel);
  u.searchParams.set("utm_medium", "share");
  return u.toString();
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / insecure context: copy through a hidden textarea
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

/**
 * Share block on a listing page: WhatsApp first, then copy link, plus the phone's
 * own share sheet where the Web Share API exists. `url` is the canonical listing
 * URL (built on the server); `priceText` is the formatted number without ₪, or
 * null when the seller didn't disclose the price.
 */
export function ShareButtons({
  url,
  title,
  city,
  priceText,
}: {
  url: string;
  title: string;
  city: string;
  priceText: string | null;
}) {
  const toast = useToast();
  // False on the server and during hydration, so both renders match; the real value after that
  const canWebShare = useSyncExternalStore(noSubscribe, phoneCanWebShare, () => false);

  // U+200F (RLM) keeps the number and ₪ in the right order inside the Hebrew line
  const summary = `${title} | ${city} | ${priceText == null ? PRICE_ON_REQUEST : `‏${priceText} ₪`}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${summary} – ראיתי את העסק הזה ב-Ownit: ${sharedUrl(url, "whatsapp")}`
  )}`;

  async function onCopy() {
    const ok = await copyText(sharedUrl(url, "copy_link"));
    toast.show(ok ? { text: "הקישור הועתק", tone: "ok" } : { text: "לא הצלחנו להעתיק את הקישור", tone: "error" });
  }

  async function onWebShare() {
    try {
      await navigator.share({ title, text: `${summary} – ראיתי את העסק הזה ב-Ownit`, url: sharedUrl(url, "web_share") });
    } catch {
      // Cancelled by the user, or the share sheet failed: nothing to do
    }
  }

  return (
    <div className="flex flex-col gap-2" role="group" aria-label="שיתוף העסק">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="שיתוף העסק בוואטסאפ (נפתח בחלון חדש)"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        <WhatsAppGlyph />
        שיתוף בוואטסאפ
      </a>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onCopy} className="min-h-11 flex-1" aria-label="העתקת קישור לעסק">
          <LinkIcon />
          העתקת קישור
        </Button>
        {canWebShare && (
          <Button variant="outline" onClick={onWebShare} className="min-h-11 flex-1" aria-label="שיתוף העסק באפליקציה אחרת">
            <ShareIcon />
            שיתוף
          </Button>
        )}
      </div>
      {toast.node}
    </div>
  );
}

/**
 * Small "שיתוף" chip for the listing's badge row: the phone's share sheet where
 * it exists, otherwise copies the link. Same props as ShareButtons.
 */
export function ShareChip({ url, title, city, priceText }: { url: string; title: string; city: string; priceText: string | null }) {
  const toast = useToast();
  const summary = `${title} | ${city} | ${priceText == null ? PRICE_ON_REQUEST : `‏${priceText} ₪`}`;

  async function onClick() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: `${summary} – ראיתי את העסק הזה ב-Ownit`, url: sharedUrl(url, "web_share") });
      } catch {
        // Cancelled by the user: nothing to do
      }
      return;
    }
    const ok = await copyText(sharedUrl(url, "copy_link"));
    toast.show(ok ? { text: "הקישור הועתק", tone: "ok" } : { text: "לא הצלחנו להעתיק את הקישור", tone: "error" });
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label="שיתוף העסק"
        // Phones: an icon-only circle so it stays on the badge row; the label shows from sm
        className="ms-auto inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-700 transition-colors hover:border-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:px-3"
      >
        <ShareIcon />
        <span className="hidden sm:inline">שיתוף</span>
      </button>
      {toast.node}
    </>
  );
}

export function WhatsAppGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

const stroke = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "h-4 w-4 shrink-0",
} as const;

function LinkIcon() {
  return (
    <svg {...stroke}>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg {...stroke}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
    </svg>
  );
}
