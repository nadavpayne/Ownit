import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { isDirectUploadEnabled } from "@/lib/blobConfig";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { EditBusinessForm } from "@/components/business/EditBusinessForm";

export const metadata: Metadata = { title: "עריכת מודעה - Ownit", robots: { index: false } };

export default async function EditBusinessPage({ params }: PageProps<"/my-businesses/[id]/edit">) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(`/my-businesses/${id}/edit`)}`);

  const business = await prisma.business.findUnique({
    where: { id },
    select: {
      id: true,
      sellerId: true,
      type: true,
      status: true,
      title: true,
      categoryId: true,
      cityId: true,
      address: true,
      price: true,
      reasonForSale: true,
      description: true,
      mainImageUrl: true,
      contactName: true,
      contactEmail: true,
      contactPhone: true,
      images: { select: { url: true }, orderBy: { order: "asc" } },
      financials: true,
      partnershipDetails: { select: { partnerType: true } },
      seller: { select: { fullName: true, email: true, phone: true } },
    },
  });
  // Someone else's listing looks the same as a missing one
  if (!business || (business.sellerId !== session.user.id && session.user.role !== "ADMIN")) notFound();

  const [categoryGroups, cities] = await Promise.all([getCategoryGroups(), getCities()]);
  const f = business.financials;
  const digits = (n: number | null | undefined) => (n == null ? "" : String(n));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/my-businesses" className="text-sm font-semibold text-brand-700 hover:underline">
        → חזרה לעסקים שלי
      </Link>
      <h1 className="mt-3 text-2xl font-extrabold text-slate-900 md:text-3xl">עריכת המודעה</h1>
      <p className="mt-1 text-sm text-slate-500">
        {BUSINESS_TYPE_LABELS[business.type]} ·{" "}
        {business.status === "PUBLISHED" || business.status === "SOLD"
          ? "השינויים יופיעו במודעה מיד אחרי השמירה."
          : business.status === "REJECTED"
            ? "אחרי השמירה המודעה תישלח שוב לאישור."
            : "המודעה עדיין ממתינה לאישור."}
      </p>

      <div className="mt-8">
        <EditBusinessForm
          businessId={business.id}
          type={business.type}
          categoryGroups={categoryGroups}
          cities={cities}
          directUpload={isDirectUploadEnabled()}
          photos={[business.mainImageUrl, ...business.images.map((i) => i.url)].filter((u): u is string => !!u)}
          initial={{
            title: business.title,
            categoryId: business.categoryId,
            cityId: business.cityId,
            address: business.address ?? "",
            price: business.price.toFixed(0),
            reasonForSale: business.reasonForSale ?? "",
            description: business.description,
            // Listings from before contact details were stored fall back to the account's
            contactName: business.contactName ?? business.seller.fullName,
            contactEmail: business.contactEmail ?? business.seller.email,
            contactPhone: business.contactPhone ?? business.seller.phone ?? "",
            partnerType: business.partnershipDetails?.partnerType ?? "",
            businessAgeYears: digits(f?.businessAgeYears),
            employeeCount: digits(f?.employeeCount),
            revenueRange: f?.revenueRange ?? "",
            annualRevenue: digits(f?.annualRevenue),
            ownerMonthlyProfit: digits(f?.ownerMonthlyProfit),
            monthlyRent: digits(f?.monthlyRent),
            otherMonthlyCosts: digits(f?.otherMonthlyCosts),
            trend: f?.trend ?? "",
            financialsVisibility: f?.financialsVisibility ?? "RANGE",
          }}
        />
      </div>
    </div>
  );
}
