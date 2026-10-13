import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS, type RevenueRangeValue } from "@/lib/financials";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { getImageCredit, isIllustrativeImage } from "@/lib/images";
import { IllustrativeIcon } from "@/components/business/IllustrativeLabel";

export type BusinessCardData = {
  id: string;
  title: string;
  price: { toString(): string };
  mainImageUrl: string | null;
  status: string;
  type: string;
  verificationStatus?: string;
  category: { name: string };
  city: { name: string };
  // Turnover is shown publicly only as a range
  financials?: { revenueRange: RevenueRangeValue | null } | null;
};

export function BusinessCard({ business }: { business: BusinessCardData }) {
  const isVerified = business.verificationStatus === "VERIFIED";
  const isSold = business.status === "SOLD";
  const revenue = business.financials?.revenueRange
    ? REVENUE_RANGE_LABELS[business.financials.revenueRange]
    : null;

  return (
    <Link
      href={`/businesses/${business.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {business.mainImageUrl ? (
          <Image
            src={business.mainImageUrl}
            alt={business.title}
            fill
            className="object-cover transition-transform group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 25vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300">
            <span className="text-sm">אין תמונה</span>
          </div>
        )}
        {isIllustrativeImage(business.mainImageUrl) && <IllustrativeIcon credit={getImageCredit(business.mainImageUrl)} />}
        {(isVerified || isSold) && (
          <div className="absolute right-3 top-3 flex flex-col items-start gap-2">
            {isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 py-1 pe-3 ps-2 text-xs font-bold text-white shadow-md ring-2 ring-white">
                <ShieldCheckIcon />
                מחזור מאומת
              </span>
            )}
            {isSold && <Badge color="slate">נמכר</Badge>}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge color="brand">{business.category.name}</Badge>
          <Badge color="brand">{BUSINESS_TYPE_LABELS[business.type] ?? business.type}</Badge>
        </div>
        <h3 className="line-clamp-2 text-base font-bold text-slate-900">{business.title}</h3>
        <p className="text-sm text-slate-500">{business.city.name}</p>
        <div className="mt-auto">
          <p className="text-lg font-extrabold text-brand-700">{formatPrice(business.price)}</p>
          {revenue && (
            <p className="mt-0.5 text-sm text-slate-500">
              מחזור שנתי: <span className="font-semibold text-slate-700">{revenue}</span>
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

function ShieldCheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </svg>
  );
}
