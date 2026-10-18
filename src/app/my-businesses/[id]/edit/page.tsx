import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getListingForEdit } from "@/lib/listingEdit";
import { isDirectUploadEnabled } from "@/lib/blobConfig";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { EditBusinessForm } from "@/components/business/EditBusinessForm";

export const metadata: Metadata = { title: "עריכת מודעה - Ownit", robots: { index: false } };

export default async function EditBusinessPage({ params }: PageProps<"/my-businesses/[id]/edit">) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(`/my-businesses/${id}/edit`)}`);

  const business = await getListingForEdit(id);
  // Someone else's listing looks the same as a missing one
  if (!business || (business.sellerId !== session.user.id && session.user.role !== "ADMIN")) notFound();

  const [categoryGroups, cities] = await Promise.all([getCategoryGroups(), getCities()]);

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
          photos={business.photos}
          initial={business.values}
        />
      </div>
    </div>
  );
}
