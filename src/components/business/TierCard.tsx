import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { VerifiedBadge } from "@/components/business/VerifiedBadge";
import { IllustrativeIcon } from "@/components/business/IllustrativeLabel";
import type { BusinessCardData } from "@/components/business/BusinessCard";
import { formatPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS } from "@/lib/financials";
import { getImageCredit, isIllustrativeImage } from "@/lib/images";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { getListingPath } from "@/lib/seo/slugs";
import { CardFavoriteHeart } from "@/components/business/CardFavoriteHeart";

/** The exact turnover where the seller chose exact numbers, otherwise the range (as on BusinessCard). */
function revenueText(f: BusinessCardData["financials"]): string | null {
  if (f?.financialsVisibility === "EXACT" && f.annualRevenue != null)
    return formatPrice(f.annualRevenue);
  return f?.revenueRange ? REVENUE_RANGE_LABELS[f.revenueRange] : null;
}

/**
 * The bigger cards of the paid packages. "fast" (מכירה מהירה): a full-width card with a large photo
 * on top (beside the text from md up) and the description. "featured" (מודגש): a row with the
 * photo beside the text, the description, and an orange tint.
 */
export function TierCard({
  business,
  tier,
  description,
}: {
  business: BusinessCardData;
  tier: "fast" | "featured";
  description: string;
}) {
  const fast = tier === "fast";
  // A sold listing keeps only its price
  const revenue = business.status === "SOLD" ? null : revenueText(business.financials);
  const type = BUSINESS_TYPE_LABELS[business.type] ?? business.type;

  return (
    <div className="relative h-full">
      <Link
        href={getListingPath(business)}
        className={`group flex h-full overflow-hidden rounded-2xl border transition-shadow hover:shadow-lg ${
          fast
            ? "flex-col border-slate-200 bg-white shadow-sm md:flex-row"
            : "flex-row border-brand-300 bg-brand-50"
        }`}
      >
        <div
          className={`relative shrink-0 overflow-hidden bg-slate-100 ${fast ? "aspect-[16/10] w-full md:aspect-auto md:min-h-80 md:w-1/2" : "w-[38%] max-w-56 self-stretch"}`}
        >
          {business.mainImageUrl ? (
            <Image
              src={business.mainImageUrl}
              alt={business.title}
              fill
              className="object-cover transition-transform group-hover:scale-105"
              sizes={
                fast
                  ? "(max-width: 768px) 100vw, 50vw"
                  : "(max-width: 640px) 40vw, 240px"
              }
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-slate-300">
              אין תמונה
            </div>
          )}
          {isIllustrativeImage(business.mainImageUrl) && (
            <IllustrativeIcon credit={getImageCredit(business.mainImageUrl)} />
          )}
          {business.verificationStatus === "VERIFIED" && (
            <div
              className={`absolute right-3 top-3 ${fast ? "" : "hidden sm:block"}`}
            >
              <VerifiedBadge />
            </div>
          )}
        </div>

        <div
          className={`flex min-w-0 flex-1 flex-col ${fast ? "gap-2 p-5 md:p-7" : "gap-1.5 p-3 sm:p-5"}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge color="brand">{business.category.name}</Badge>
            {fast && <Badge color="brand">{type}</Badge>}
          </div>
          <h3
            className={`font-bold text-slate-900 ${fast ? "text-xl leading-snug md:text-2xl" : "line-clamp-2 text-sm leading-snug sm:text-lg"}`}
          >
            {business.title}
          </h3>
          <p
            className={`text-slate-500 ${fast ? "text-base" : "text-xs sm:text-sm"}`}
          >
            {business.city.name}
          </p>
          <p
            className={`text-slate-600 ${fast ? "line-clamp-3 text-base leading-relaxed" : "line-clamp-2 text-xs leading-relaxed sm:text-sm"}`}
          >
            {description}
          </p>
          <div
            className={`mt-auto flex flex-wrap items-baseline gap-x-5 pl-12 ${fast ? "pt-3" : "pt-1"}`}
          >
            <p
              className={`font-extrabold text-brand-700 ${fast ? "text-2xl" : "text-base sm:text-lg"}`}
            >
              {formatPrice(business.price)}
              {business.type === "RENT" && business.price != null && (
                <span className="text-sm font-semibold"> לחודש</span>
              )}
            </p>
            {revenue && (
              <p
                className={`text-slate-500 ${fast ? "text-base" : "text-xs sm:text-sm"}`}
              >
                מחזור שנתי:{" "}
                <span className="font-semibold text-slate-700">{revenue}</span>
              </p>
            )}
          </div>
        </div>
      </Link>
      <CardFavoriteHeart
        businessId={business.id}
        className="absolute bottom-3 left-3"
      />
    </div>
  );
}
