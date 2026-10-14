import type { ImageCredit } from "@/lib/images";

// Disclosure for stock photos (see lib/images). Cards get a small icon with a
// tooltip; the business page states it in plain text under the gallery.

/** Small icon for card images — place inside a `relative` image box. */
export function IllustrativeIcon({ credit }: { credit?: ImageCredit | null }) {
  return (
    <span
      title={credit ? `תמונה להמחשה · צילום: ${credit.author}, ${credit.license}` : "תמונה להמחשה"}
      className="absolute bottom-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/35 text-white/90"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
        <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
      <span className="sr-only">תמונה להמחשה</span>
    </span>
  );
}

/** Plain-text note shown under the business page gallery. */
export function IllustrativeNote() {
  return <p className="mt-2 text-xs text-slate-500">התמונות להמחשה בלבד ואינן מצולמות בעסק עצמו.</p>;
}

/** Photographer credits required by the CC BY photos in a gallery. */
export function ImageCredits({ credits }: { credits: ImageCredit[] }) {
  if (credits.length === 0) return null;
  const link = "underline decoration-slate-300 hover:text-slate-600";
  return (
    <p className="mt-1 text-xs text-slate-500">
      צילום:{" "}
      {credits.map((credit, index) => (
        <span key={credit.sourceUrl}>
          {index > 0 && " · "}
          <bdi>
            <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className={link}>
              {credit.author}
            </a>
            ,{" "}
            <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className={link}>
              {credit.license}
            </a>
          </bdi>
        </span>
      ))}
    </p>
  );
}
