import type { ReactNode } from "react";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";

export function BusinessSection({
  title,
  subtitle,
  businesses,
  emptyText,
}: {
  title: string;
  subtitle?: ReactNode;
  businesses: BusinessCardData[];
  emptyText: string;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>

      {businesses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
          {emptyText}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      )}
    </section>
  );
}
