import { ImageResponse } from "next/og";
import { heeboExtraBoldBase64, heeboRegularBase64, logoPngBase64 } from "@/generated/embedded";
import { formatNumber, PRICE_ON_REQUEST, type ListingPrice } from "@/lib/format";

// Branded share image (1200×630) for a listing, with the seller's own photo on the left when
// there is one. Illustrative photos ("תמונה להמחשה") stay out: they'd mislead in a share preview.

export const OG_SIZE = { width: 1200, height: 630 };

const NAVY = "#17304f";
const NAVY_DARK = "#0b1c33";
const ORANGE = "#ea580c";
const SLATE = "#64748b";

export type OgListing = {
  listingNumber: number;
  title: string;
  city: string;
  category: string;
  price: ListingPrice;
  verified: boolean;
  sold: boolean;
  /** Absolute URL of the seller's own photo, or null */
  photo: string | null;
};

const PHOTO_WIDTH = 470;

// Embedded at build time (scripts/embed-files.mjs): Cloudflare Workers have no file system
const assets = Promise.resolve([heeboRegularBase64, heeboExtraBoldBase64, logoPngBase64].map((b) => Buffer.from(b, "base64")));

// ------------------------------------------------------------------ RTL text
// Satori (behind next/og) has no bidi support: it lays every glyph out left to
// right and ignores `direction`. So text is reordered here instead: each word
// becomes a flex item in a wrapping `row-reverse` row (lines fill from the right
// and wrap in reading order), Hebrew runs get their characters reversed, and
// Latin / number runs ("Lust", "280,000") stay as written.

const L = "A-Za-z0-9\\u00C0-\\u024F";
// A left-to-right word: starts and ends with a letter/digit, may hold . , : / ' % & - inside
const LTR_WORD = `[${L}](?:[${L}.,:/'%&-]*[${L}%])?`;
// Left-to-right phrase: such words separated by spaces, optionally with & + / – - between ("Tel Aviv Port", "Coffee & Co")
const LTR_PHRASE = new RegExp(`${LTR_WORD}(?:(?:\\s+[&+/–-])?\\s+${LTR_WORD})*`, "g");
const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<" };

const reverseRtl = (s: string) => [...s].reverse().map((c) => MIRROR[c] ?? c).join("");

/** One item in visual (left-to-right) order: e.g. "ב-2026" → "2026-ב", "ב-Tel Aviv" → "Tel Aviv-ב". */
function visualOrder(item: string): string {
  const runs: { text: string; ltr: boolean }[] = [];
  let last = 0;
  for (const m of item.matchAll(LTR_PHRASE)) {
    if (m.index > last) runs.push({ text: item.slice(last, m.index), ltr: false });
    runs.push({ text: m[0], ltr: true });
    last = m.index + m[0].length;
  }
  if (last < item.length) runs.push({ text: item.slice(last), ltr: false });
  return runs
    .reverse()
    .map((r) => (r.ltr ? r.text : reverseRtl(r.text)))
    .join("");
}

/**
 * The text as wrap units in reading order, each already in visual order. A unit is
 * a word, except that words joined by a Latin phrase stay together, so "ב-Tel Aviv"
 * neither splits across lines nor gets its English words reversed.
 */
export function rtlItems(text: string): string[] {
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  const phrases = [...text.matchAll(LTR_PHRASE)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  const groups: { start: number; end: number }[] = [];
  for (const w of words) {
    const prev = groups.at(-1);
    // Same group as the previous word if one Latin phrase runs across the space between them
    if (prev && phrases.some((p) => p.start < prev.end && p.end > w.start)) prev.end = w.end;
    else groups.push({ ...w });
  }
  return groups.map((g) => visualOrder(text.slice(g.start, g.end)));
}

function Rtl({
  text,
  size,
  weight = 400,
  color,
  lineHeight = 1.2,
  maxLines,
}: {
  text: string;
  size: number;
  weight?: number;
  color: string;
  lineHeight?: number;
  maxLines?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row-reverse",
        flexWrap: "wrap",
        columnGap: Math.round(size * 0.27),
        fontSize: size,
        fontWeight: weight,
        color,
        lineHeight,
        ...(maxLines ? { maxHeight: Math.ceil(size * lineHeight * maxLines), overflow: "hidden" } : {}),
      }}
    >
      {rtlItems(text).map((item, i) => (
        <span key={i}>{item}</span>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ card

/** `listing` null → the generic Ownit card (unknown or non-public listing). */
export async function renderListingOgImage(listing: OgListing | null) {
  const [regular, extraBold, logo] = await assets;
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const photo = listing?.photo ?? null;
  // The text column is narrower next to a photo
  const titleSize = listing && listing.title.length > (photo ? 24 : 34) ? (photo ? 48 : 58) : photo ? 58 : 68;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#ffffff",
          fontFamily: "Heebo",
          color: NAVY,
        }}
      >
        <div style={{ display: "flex", height: 14, background: ORANGE }} />

        {/* row-reverse: the text sits on the right and the photo, when there is one, on the left */}
        <div style={{ display: "flex", flexDirection: "row-reverse", flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: photo ? "40px 56px 0 48px" : "44px 72px 0" }}>
          {/* row-reverse: the first child sits on the right, as in RTL. Next to a photo there's
              no room for the pills and the logo side by side, so the logo goes above them. */}
          <div
            style={{
              display: "flex",
              flexDirection: photo ? "column-reverse" : "row-reverse",
              justifyContent: "space-between",
              alignItems: photo ? "flex-end" : "center",
              gap: photo ? 22 : 20,
            }}
          >
            {listing ? (
              <div style={{ display: "flex", flexDirection: "row-reverse", flexWrap: "wrap", gap: 14 }}>
                <Pill text={listing.category} bg="#fff7ed" color="#c2410c" />
                {listing.verified && <Pill text="מחזור מאומת" bg="#ecfdf5" color="#047857" icon />}
                {listing.sold && <Pill text="נמכר" bg="#f1f5f9" color="#334155" />}
              </div>
            ) : (
              <div style={{ display: "flex" }} />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
            <img src={logoSrc} width={photo ? 174 : 218} height={photo ? 56 : 70} alt="" />
          </div>

          {listing ? (
            <div style={{ display: "flex", flexDirection: "column", marginTop: photo ? 26 : 40 }}>
              <Rtl text={listing.title} size={titleSize} weight={800} color={NAVY_DARK} lineHeight={1.15} maxLines={2} />
              <div style={{ display: "flex", flexDirection: "column", marginTop: 16 }}>
                <Rtl text={listing.city} size={36} color={SLATE} />
              </div>
              <div style={{ display: "flex", flexDirection: "row-reverse", alignItems: "baseline", gap: 18, marginTop: 26 }}>
                {listing.price == null ? (
                  <Rtl text={PRICE_ON_REQUEST} size={56} weight={800} color={ORANGE} />
                ) : (
                  <>
                    <Rtl text="מחיר מבוקש" size={30} color={SLATE} />
                    <Rtl text={`${formatNumber(listing.price.toString())} ₪`} size={photo ? 60 : 66} weight={800} color={ORANGE} />
                  </>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 90 }}>
              <Rtl text="קנייה ומכירה של עסקים" size={72} weight={800} color={NAVY_DARK} />
              <div style={{ display: "flex", flexDirection: "column", marginTop: 20 }}>
                <Rtl text="המרקטפלייס לעסקים למכירה בישראל" size={38} color={SLATE} />
              </div>
            </div>
          )}
        </div>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img>
          <img src={photo} width={PHOTO_WIDTH} height={OG_SIZE.height - 14 - 84} alt="" style={{ objectFit: "cover" }} />
        )}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row-reverse",
            justifyContent: "space-between",
            alignItems: "center",
            height: 84,
            padding: "0 72px",
            background: NAVY,
          }}
        >
          <Rtl text={listing ? `מס' מודעה ${listing.listingNumber}` : "קנייה ומכירה של עסקים"} size={28} color="#ffffff" />
          <span style={{ fontSize: 28, fontWeight: 800, color: "#ffffff" }}>ownit-il.com</span>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Heebo", data: regular, weight: 400, style: "normal" },
        { name: "Heebo", data: extraBold, weight: 800, style: "normal" },
      ],
    }
  );
}

function Pill({ text, bg, color, icon = false }: { text: string; bg: string; color: string; icon?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row-reverse",
        alignItems: "center",
        gap: 10,
        padding: "10px 24px",
        borderRadius: 999,
        background: bg,
      }}
    >
      {icon && (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
          <path d="M8.5 12l2.5 2.5 4.5-5" />
        </svg>
      )}
      <Rtl text={text} size={28} weight={800} color={color} />
    </div>
  );
}
