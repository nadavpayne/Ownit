import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatPrice, type ListingPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS, type RevenueRangeValue } from "@/lib/financials";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { getImageCredit, isIllustrativeImage } from "@/lib/images";
import { IllustrativeIcon } from "@/components/business/IllustrativeLabel";
import { VerifiedBadge } from "@/components/business/VerifiedBadge";
import { getListingPath } from "@/lib/seo/slugs";
import { CardFavoriteHeart } from "@/components/business/CardFavoriteHeart";
import type { ReactNode } from "react";

export type BusinessCardData = {
  listingNumber: number;
  id: string;
  title: string;
  price: ListingPrice;
  mainImageUrl: string | null;
  status: string;
  type: string;
  verificationStatus?: string;
  category: { name: string; slug: string };
  city: { name: string };
  // Turnover is shown publicly only as a range
  financials?: {
    revenueRange: RevenueRangeValue | null;
    annualRevenue?: number | null;
    financialsVisibility?: "EXACT" | "RANGE";
  } | null;
};

/**
 * `rowOnMobile`: on phones the card is a horizontal row (photo on the right,
 * details beside it) so several listings fit on screen; from sm up it's the
 * regular vertical card. Used on the /businesses results list.
 * `compactOnMobile`: on phones a small vertical card (two fit side by side), with
 * category and type on one line; from sm up it's the regular card.
 * `imageSizes`: overrides the photo's `sizes` when the card sits in a different layout.
 * `categoryHref`: makes the category tag a link (to the category's own page, e.g. פיצריות למכירה).
 */
export function BusinessCard({
  business,
  rowOnMobile = false,
  compactOnMobile = false,
  imageSizes,
  categoryHref,
}: {
  business: BusinessCardData;
  rowOnMobile?: boolean;
  compactOnMobile?: boolean;
  imageSizes?: string;
  categoryHref?: string;
}) {
  const isVerified = business.verificationStatus === "VERIFIED";
  const isSold = business.status === "SOLD";
  // Nothing to save on the wizard's preview card or on a business that's already sold
  const showHeart = business.id !== "preview" && !isSold;
  // The exact figure where the seller chose exact numbers, otherwise the range
  const f = business.financials;
  // A sold listing keeps only its price
  const revenue = isSold ? null :
    f?.financialsVisibility === "EXACT" && f.annualRevenue != null
      ? formatPrice(f.annualRevenue)
      : f?.revenueRange
        ? REVENUE_RANGE_LABELS[f.revenueRange]
        : null;
  const category = categoryHref ? (
    <Link href={categoryHref} className="relative z-[2] hover:underline">
      {business.category.name}
    </Link>
  ) : (
    business.category.name
  );

  return (
    // The heart sits beside the link, not inside it: a button can't live in an <a>
    <div className="relative h-full">
    <CardShell
      // A sold business is shown as a success story only: its card doesn't open the listing
      href={isSold ? null : getListingPath(business)}
      title={business.title}
      overlay={!!categoryHref}
      className={`group flex h-full overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow ${isSold ? "" : "hover:shadow-lg"} ${
        rowOnMobile ? "flex-row sm:flex-col" : "flex-col"
      }`}
    >
      <div
        className={`relative overflow-hidden bg-slate-100 ${
          rowOnMobile ? "min-h-28 w-[36%] max-w-40 shrink-0 self-stretch sm:aspect-[4/3] sm:min-h-0 sm:w-full sm:max-w-none" : "aspect-[4/3] w-full"
        }`}
      >
        {business.mainImageUrl ? (
          <Image
            src={business.mainImageUrl}
            alt={business.title}
            fill
            className="object-cover transition-transform group-hover:scale-105"
            sizes={imageSizes ?? (rowOnMobile ? "(max-width: 640px) 40vw, (max-width: 1024px) 50vw, 33vw" : "(max-width: 768px) 100vw, 25vw")}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300">
            <span className="text-sm">אין תמונה</span>
          </div>
        )}
        {isIllustrativeImage(business.mainImageUrl) && <IllustrativeIcon credit={getImageCredit(business.mainImageUrl)} />}
        {(isVerified || isSold) && (
          // The phone row's photo is narrow, so there the pills are replaced by the compact ones below
          <div className={`absolute right-3 top-3 flex-col items-start gap-2 ${rowOnMobile ? "hidden sm:flex" : "flex"}`}>
            {isVerified && (
              <VerifiedBadge />
            )}
            {isSold && <Badge color="slate">נמכר</Badge>}
          </div>
        )}
        {rowOnMobile && isVerified && (
          <span
            title="מחזור מאומת"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md ring-2 ring-white sm:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
              <path d="M8.5 12l2.5 2.5 4.5-5" />
            </svg>
            <span className="sr-only">מחזור מאומת</span>
          </span>
        )}
        {rowOnMobile && isSold && (
          <span className="absolute inset-x-0 bottom-0 bg-slate-900/70 py-0.5 text-center text-xs font-bold text-white sm:hidden">נמכר</span>
        )}
      </div>

      <div className={`flex min-w-0 flex-1 flex-col ${rowOnMobile || compactOnMobile ? "gap-1 p-3 sm:gap-2 sm:p-4" : "gap-2 p-4"}`}>
        {rowOnMobile || compactOnMobile ? (
          <>
            {/* Phone row: category and type as one compact line */}
            <p className="truncate text-xs font-semibold text-brand-700 sm:hidden">
              {category} · {BUSINESS_TYPE_LABELS[business.type] ?? business.type}
            </p>
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              <Badge color="brand">{category}</Badge>
              <Badge color="brand">{BUSINESS_TYPE_LABELS[business.type] ?? business.type}</Badge>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="brand">{category}</Badge>
            <Badge color="brand">{BUSINESS_TYPE_LABELS[business.type] ?? business.type}</Badge>
          </div>
        )}
        <h3 className={`line-clamp-2 font-bold text-slate-900 ${rowOnMobile || compactOnMobile ? "text-sm leading-snug sm:text-base" : "text-base"}`}>{business.title}</h3>
        <p className={`text-slate-500 ${rowOnMobile || compactOnMobile ? "text-xs sm:text-sm" : "text-sm"}`}>{business.city.name}</p>
        {/* pl: room for the favorite heart at the bottom-left corner */}
        <div className={`mt-auto ${showHeart ? "pl-9" : ""}`}>
          <p className={`font-extrabold text-brand-700 ${rowOnMobile || compactOnMobile ? "text-base sm:text-lg" : "text-lg"}`}>
            {formatPrice(business.price)}
            {business.type === "RENT" && business.price != null && <span className="text-sm font-semibold"> לחודש</span>}
          </p>
          {revenue && (
            <p className={`mt-0.5 text-slate-500 ${rowOnMobile || compactOnMobile ? "text-xs sm:text-sm" : "text-sm"}`}>
              מחזור שנתי: <span className="font-semibold text-slate-700">{revenue}</span>
            </p>
          )}
        </div>
      </div>
    </CardShell>
    {showHeart && <CardFavoriteHeart businessId={business.id} className="absolute bottom-2 left-2" />}
    </div>
  );
}

/**
 * The card's clickable shell (a plain box when `href` is null): one link around everything, or, when the card holds a link of its own
 * (the category tag), a box with the listing link stretched over it, since a link can't sit inside another.
 */
function CardShell({ href, title, overlay, className, children }: { href: string | null; title: string; overlay: boolean; className: string; children: ReactNode }) {
  if (!href) return <div className={className}>{children}</div>;
  if (!overlay) return <Link href={href} className={className}>{children}</Link>;
  return (
    <div className={`relative ${className}`}>
      {children}
      <Link href={href} aria-label={title} className="absolute inset-0 z-[1] rounded-2xl" />
    </div>
  );
}
