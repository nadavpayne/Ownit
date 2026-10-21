import type { ReactNode } from "react";
import Link from "next/link";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";
import { BusinessCarousel } from "@/components/business/BusinessCarousel";
import { SingleCardCarousel } from "@/components/business/SingleCardCarousel";

export function BusinessSection({
  title,
  subtitle,
  businesses,
  emptyText,
  layout = "grid",
  viewAllHref,
}: {
  title: string;
  subtitle?: ReactNode;
  businesses: BusinessCardData[];
  emptyText: string;
  /** Phones: "carousel" and "single" both show one card at a time. Above that, "carousel" pages through two rows of cards; "single" pages through one row. */
  layout?: "grid" | "carousel" | "single";
  viewAllHref?: string;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:py-10">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {viewAllHref && businesses.length > 0 && (
          <Link href={viewAllHref} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">
            לכל העסקים ←
          </Link>
        )}
      </div>

      {businesses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          {emptyText}
        </p>
      ) : layout === "carousel" ? (
        // Phones get the one-card carousel; the paged multi-card one starts at sm
        <>
          <div className="sm:hidden">
            <SingleCardCarousel label={title}>
              {businesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </SingleCardCarousel>
          </div>
          <div className="hidden sm:block">
            <BusinessCarousel label={title}>
              {businesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </BusinessCarousel>
          </div>
        </>
      ) : layout === "single" ? (
        // Phones: one-card carousel. Tablet and up: a single row paged with the arrows
        <>
          <div className="sm:hidden">
            <SingleCardCarousel label={title}>
              {businesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </SingleCardCarousel>
          </div>
          <div className="hidden sm:block">
            <BusinessCarousel label={title} rows={1}>
              {businesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </BusinessCarousel>
          </div>
        </>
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
