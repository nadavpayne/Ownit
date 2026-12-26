import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { BUSINESS_STATUS_LABELS, BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";
import { MyBusinessActions } from "@/components/business/MyBusinessActions";
import { getListingPath } from "@/lib/seo/slugs";
import { payPath } from "@/lib/payments/leaveForPayment";

export const metadata: Metadata = { title: "העסקים שלי", robots: { index: false } };

const STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-800",
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
  SOLD: "bg-slate-100 text-slate-700",
} as const;

const STATUS_NOTES = {
  PENDING: "המודעה נבדקת ותתפרסם אחרי אישור של צוות Ownit.",
  PUBLISHED: "המודעה מוצגת באתר. שינויים שתשמרו יופיעו בה מיד.",
  REJECTED: "המודעה לא אושרה לפרסום. אפשר לערוך אותה, והיא תישלח שוב לאישור.",
  SOLD: "המודעה מסומנת כנמכרה ומוצגת ב\"נמכרו לאחרונה\" בדף הבית.",
} as const;

// A seller's own listings, with their status, numbers and what can be done with each
export default async function MyBusinessesPage({ searchParams }: PageProps<"/my-businesses">) {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/my-businesses");
  const { updated } = await searchParams;

  const businesses = await prisma.business.findMany({
    where: { sellerId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      type: true,
      status: true,
      billingStatus: true,
      price: true,
      mainImageUrl: true,
      viewCount: true,
      createdAt: true,
      soldAt: true,
      city: { select: { name: true } },
      listingNumber: true, category: { select: { name: true, slug: true } },
      _count: { select: { leads: true, favorites: true } },
    },
  });
  const updatedTitle = typeof updated === "string" ? businesses.find((b) => b.id === updated)?.title : undefined;

  return (
    <div>
      {/* Same photo header as the home page and /businesses */}
      <div className="relative overflow-hidden px-4 pb-8 pt-6 text-center text-white md:pb-12 md:pt-10">
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
        <div className="relative">
          <h1 className={`text-[26px] font-extrabold leading-tight md:text-4xl ${HERO_TITLE_SHADOW}`}>העסקים שלי</h1>
          <p className={`mt-2 text-sm text-white/90 md:text-base ${HERO_TITLE_SHADOW}`}>ניהול המודעות שפרסמת: עריכה, סימון כנמכר ומחיקה</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 pb-12">
        {updatedTitle && (
          <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            ✓ השינויים ב&quot;{updatedTitle}&quot; נשמרו
          </p>
        )}

        {businesses.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
            <p className="text-lg font-bold text-slate-800">עדיין לא פרסמת עסקים</p>
            <p className="mt-1 text-sm text-slate-500">עסקים שתפרסמו יופיעו כאן, ומכאן תוכלו לערוך ולנהל אותם</p>
            <Link
              href="/add-business"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              פרסום עסק למכירה
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-8 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-500">{businesses.length === 1 ? "מודעה אחת" : `${businesses.length} מודעות`}</p>
              <Link href="/add-business" className="text-sm font-semibold text-brand-700 hover:underline">
                + פרסום עסק נוסף
              </Link>
            </div>

            <ul className="mt-4 flex flex-col gap-4">
              {businesses.map((b) => (
                <li key={b.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                    <Link
                      href={getListingPath(b)}
                      className="relative block aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:w-48"
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      {b.mainImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- seller's own photo, small thumbnail
                        <img src={b.mainImageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-sm text-slate-400">אין תמונה</span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[b.status]}`}>
                          {BUSINESS_STATUS_LABELS[b.status]}
                        </span>
                        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                          {BUSINESS_TYPE_LABELS[b.type]}
                        </span>
                      </div>
                      <h2 className="mt-2 text-lg font-bold text-slate-900">
                        <Link href={getListingPath(b)} className="hover:text-brand-700">
                          {b.title}
                        </Link>
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {b.city.name} · {b.category.name}
                      </p>
                      <p className="mt-1 font-bold text-brand-700">
                        {formatPrice(b.price)}
                        {b.type === "RENT" && <span className="text-sm font-medium text-slate-500"> לחודש</span>}
                      </p>

                      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                        <Stat label="צפיות" value={b.viewCount} />
                        <Stat label="פניות" value={b._count.leads} />
                        <Stat label="שמרו למועדפים" value={b._count.favorites} />
                        <div className="flex gap-1">
                          <dt>פורסם ב-</dt>
                          <dd className="font-semibold text-slate-900">{b.createdAt.toLocaleDateString("he-IL")}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-5">
                    {b.status === "PENDING" && (b.billingStatus === "pending" || b.billingStatus === "failed") ? (
                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        <p className="text-sm text-slate-600">המודעה שמורה ומחכה לתשלום. היא תיבדק ותתפרסם אחריו.</p>
                        <Link href={payPath(b.id)} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                          להמשך לתשלום
                        </Link>
                      </div>
                    ) : (
                      <p className="mb-3 text-sm text-slate-600">{STATUS_NOTES[b.status]}</p>
                    )}
                    <MyBusinessActions businessId={b.id} listingPath={getListingPath(b)} title={b.title} status={b.status} />
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-6 text-center text-xs text-slate-500">
              פניות של קונים מגיעות לצוות Ownit, שמעביר אותן אליכם.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex gap-1">
      <dt>{label}:</dt>
      <dd className="font-semibold text-slate-900">{value.toLocaleString("he-IL")}</dd>
    </div>
  );
}
