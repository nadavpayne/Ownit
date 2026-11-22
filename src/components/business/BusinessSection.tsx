import type { ReactNode } from "react";
import Link from "next/link";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";
import { BusinessCarousel } from "@/components/business/BusinessCarousel";
import { BusinessPeekCarousel } from "@/components/business/BusinessPeekCarousel";

export function BusinessSection({
  title,
  subtitle,
  businesses,
  emptyText,
  layout = "grid",
  viewAllHref,
  phonePeek,
}: {
  title: string;
  subtitle?: ReactNode;
  businesses: BusinessCardData[];
  emptyText: string;
  /** Phones: "carousel" and "single" both show one card at a time. Above that, "carousel" pages through two rows of cards; "single" pages through one row. "peek" is one free-scrolling row with the next card showing at the edge. */
  layout?: "grid" | "carousel" | "single" | "peek";
  viewAllHref?: string;
  /** "carousel" and "single": phones show one card with half (smaller cards) or a quarter of the next peeking. */
  phonePeek?: "half" | "quarter";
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
            לכל העסקים למכירה ←
          </Link>
        )}
      </div>

      {businesses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          {emptyText}
        </p>
      ) : layout === "peek" ? (
        <BusinessPeekCarousel label={title}>
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} imageSizes="(max-width: 640px) 85vw, 45vw" />
          ))}
        </BusinessPeekCarousel>
      ) : layout === "carousel" || layout === "single" ? (
        // One list for every screen size (phones swipe one card at a time), so each listing is in the HTML once
        <BusinessCarousel label={title} rows={layout === "single" ? 1 : 2} phonePeek={phonePeek}>
          {businesses.map((business) => (
            <BusinessCard
              key={business.id}
              business={business}
              compactOnMobile={phonePeek === "half"}
              imageSizes={phonePeek ? "(max-width: 640px) 80vw, 25vw" : undefined}
            />
          ))}
        </BusinessCarousel>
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
