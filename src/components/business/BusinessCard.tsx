import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatPrice } from "@/lib/format";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";

export type BusinessCardData = {
  id: string;
  title: string;
  price: { toString(): string };
  mainImageUrl: string | null;
  status: string;
  type: string;
  category: { name: string };
  city: { name: string };
};

export function BusinessCard({ business }: { business: BusinessCardData }) {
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
        {business.status === "SOLD" && (
          <div className="absolute right-3 top-3">
            <Badge color="slate">נמכר</Badge>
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
        <p className="mt-auto text-lg font-extrabold text-brand-700">
          {formatPrice(business.price)}
        </p>
      </div>
    </Link>
  );
}
