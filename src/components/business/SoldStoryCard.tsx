import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { formatPrice } from "@/lib/format";
import { getImageCredit, isIllustrativeImage } from "@/lib/images";
import { daysToSell, messageTime, soldInLabel } from "@/lib/soldStory";
import { IllustrativeIcon } from "@/components/business/IllustrativeLabel";
import { VerifiedBadge } from "@/components/business/VerifiedBadge";
import type { BusinessCardData } from "@/components/business/BusinessCard";

export type SoldStoryData = BusinessCardData & {
  createdAt: Date;
  soldAt: Date | null;
  soldMessage: string | null;
  soldMessageAt: Date | null;
};

/**
 * A sold business as a success story: a tall photo with a "נמכר" stamp and how long it took to
 * sell, and, when the seller sent one, their WhatsApp message as a chat bubble over the photo.
 * Not a link: a sold listing has nothing left to open. Only the asking price, never the turnover.
 */
export function SoldStoryCard({ business }: { business: SoldStoryData }) {
  const days = daysToSell(business.createdAt, business.soldAt);
  const message = business.soldMessage;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100">
        {business.mainImageUrl ? (
          <Image src={business.mainImageUrl} alt={business.title} fill className="object-cover" sizes="(max-width: 640px) 85vw, 45vw" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-slate-300">אין תמונה</div>
        )}
        {isIllustrativeImage(business.mainImageUrl) && <IllustrativeIcon credit={getImageCredit(business.mainImageUrl)} />}

        {/* The stamp, tilted like a rubber stamp */}
        <span className="absolute left-3 top-3 -rotate-[8deg] rounded-md border-2 border-red-600 bg-white/95 px-3 py-0.5 text-sm font-extrabold text-red-700 shadow-sm">
          נמכר
        </span>
        <div className="absolute right-3 top-3 flex flex-col items-start gap-2">
          {days != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/95 px-3 py-1 text-xs font-bold text-emerald-800 shadow-sm">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="h-3.5 w-3.5">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {soldInLabel(days)}
            </span>
          )}
          {!message && business.verificationStatus === "VERIFIED" && <VerifiedBadge />}
        </div>

        {message && (
          <figure className="absolute inset-x-3 bottom-3 rounded-xl bg-white/95 p-3 shadow-md">
            <figcaption className="mb-2 text-xs font-semibold text-slate-500">הודעה מהמוכר, אחרי המכירה</figcaption>
            {/* WhatsApp-style bubble of the seller's own words: green, sent, with the time and ✓✓ */}
            <blockquote className="ms-auto max-w-[92%] whitespace-pre-line rounded-xl rounded-bl-sm bg-[#dcf8c6] px-3 pb-1.5 pt-2 text-sm leading-relaxed text-[#173404]">
              {message}
              {business.soldMessageAt && (
                <span className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-[#3b6d11]" dir="ltr">
                  {messageTime(business.soldMessageAt)}
                  <svg aria-hidden="true" viewBox="0 0 24 16" fill="none" stroke="#34b7f1" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-4">
                    <path d="M1 8l4 4 8-9M9 12l1 1 8-9" />
                  </svg>
                </span>
              )}
            </blockquote>
          </figure>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex flex-wrap gap-2">
          <Badge color="brand">{business.category.name}</Badge>
        </div>
        <h3 className="line-clamp-2 text-base font-bold text-slate-900">{business.title}</h3>
        <p className="text-sm text-slate-500">
          {business.city.name}
          {business.price != null && <> · מחיר מבוקש {formatPrice(business.price)}</>}
        </p>
      </div>
    </article>
  );
}
