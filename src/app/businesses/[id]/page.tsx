import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBusinessById, incrementBusinessViewCount } from "@/lib/queries";
import { formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { BusinessGallery } from "@/components/business/BusinessGallery";
import { FavoriteButton } from "@/components/business/FavoriteButton";
import { ContactSellerForm } from "@/components/business/ContactSellerForm";
import { ModerationActions } from "@/components/business/ModerationActions";
import {
  BUSINESS_TYPE_LABELS,
  PARTNER_TYPE_LABELS,
} from "@/lib/validations/business";

export default async function BusinessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  const business = await getBusinessById(id);
  if (!business) notFound();

  const isOwnerOrAdmin =
    session?.user?.id === business.sellerId || session?.user?.role === "ADMIN";

  if ((business.status === "PENDING" || business.status === "REJECTED") && !isOwnerOrAdmin) {
    notFound();
  }

  if (business.status === "PUBLISHED" || business.status === "SOLD") {
    await incrementBusinessViewCount(id);
  }

  const favorite = session?.user
    ? await prisma.favorite.findUnique({
        where: { userId_businessId: { userId: session.user.id, businessId: id } },
      })
    : null;

  const financials = business.financials;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {business.status === "PENDING" && isOwnerOrAdmin && (
        <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          <p>העסק ממתין לאישור אדמין ואינו מוצג עדיין באתר לציבור.</p>
          {session?.user?.role === "ADMIN" && (
            <div className="mt-3">
              <ModerationActions businessId={business.id} />
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BusinessGallery
            mainImageUrl={business.mainImageUrl}
            images={business.images}
            title={business.title}
          />

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge color="brand">{business.category.name}</Badge>
            <Badge color="slate">{BUSINESS_TYPE_LABELS[business.type]}</Badge>
            {business.status === "SOLD" && <Badge color="slate">נמכר</Badge>}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 md:text-3xl">
            {business.title}
          </h1>
          <p className="mt-1 text-slate-500">
            {business.city.name}
            {business.address && isOwnerOrAdmin ? ` · ${business.address}` : ""}
          </p>
          {business.address && !isOwnerOrAdmin && (
            <p className="mt-1 text-xs text-slate-400">
              הכתובת המדויקת חסויה — תוצג לאחר יצירת קשר עם המוכר
            </p>
          )}

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="mb-3 text-lg font-bold text-slate-900">תיאור העסק</h2>
            <p className="whitespace-pre-line leading-relaxed text-slate-700">
              {business.description}
            </p>
          </div>

          {business.reasonForSale && (
            <div className="mt-6">
              <h2 className="mb-2 text-lg font-bold text-slate-900">סיבת המכירה</h2>
              <p className="leading-relaxed text-slate-700">{business.reasonForSale}</p>
            </div>
          )}

          {business.partnershipDetails && (
            <div className="mt-6">
              <h2 className="mb-2 text-lg font-bold text-slate-900">סוג שותפות מבוקש</h2>
              <p className="text-slate-700">
                {PARTNER_TYPE_LABELS[business.partnershipDetails.partnerType]}
              </p>
            </div>
          )}

          {financials && (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="mb-4 text-lg font-bold text-slate-900">נתונים פיננסיים</h2>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {financials.annualRevenue != null && (
                  <FinancialItem label="מחזור שנתי" value={formatPrice(Number(financials.annualRevenue))} />
                )}
                {financials.avgMonthlyIncome != null && (
                  <FinancialItem label="הכנסה חודשית ממוצעת" value={formatPrice(Number(financials.avgMonthlyIncome))} />
                )}
                {financials.monthlyOperatingCosts != null && (
                  <FinancialItem label="עלויות תפעול חודשיות" value={formatPrice(Number(financials.monthlyOperatingCosts))} />
                )}
                {financials.businessAgeYears != null && (
                  <FinancialItem label="ותק העסק" value={`${financials.businessAgeYears} שנים`} />
                )}
                {financials.employeeCount != null && (
                  <FinancialItem label="מספר עובדים" value={String(financials.employeeCount)} />
                )}
                {financials.hasProfitLossReport != null && (
                  <FinancialItem
                    label="דוח רווח והפסד"
                    value={financials.hasProfitLossReport ? "קיים" : "לא קיים"}
                  />
                )}
              </dl>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 p-6 lg:sticky lg:top-24">
          <p className="text-sm text-slate-500">מחיר</p>
          <p className="mt-1 text-3xl font-extrabold text-brand-700">
            {formatPrice(Number(business.price))}
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <ContactSellerForm businessId={business.id} />
            <FavoriteButton businessId={business.id} initiallyFavorited={!!favorite} />
          </div>
        </aside>
      </div>
    </div>
  );
}

function FinancialItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-base font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
