import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getPendingBusinesses } from "@/lib/queries";
import { BusinessCard } from "@/components/business/BusinessCard";

export default async function AdminPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();

  const pending = await getPendingBusinesses();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-slate-900">עסקים ממתינים לאישור</h1>

      {pending.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">
          אין עסקים שממתינים לאישור כרגע.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pending.map((business) => (
            <div key={business.id} className="flex flex-col gap-2">
              <BusinessCard business={business} />
              <p className="px-1 text-xs text-slate-500">
                פורסם ע&quot;י {business.seller.fullName} ({business.seller.email})
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
