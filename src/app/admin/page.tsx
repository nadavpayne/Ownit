import { getPendingBusinesses, resolveContact } from "@/lib/queries";
import { BusinessCard } from "@/components/business/BusinessCard";
import { trafficSourceLabel } from "@/lib/leadSource";
import { requireAdminPage } from "@/lib/adminGuard";

export const metadata = { title: "מודעות לאישור" };

export default async function AdminPage() {
  await requireAdminPage();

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
          {pending.map((business) => {
            const contact = resolveContact(business);
            return (
              <div key={business.id} className="flex flex-col gap-2">
                <BusinessCard business={business} />
                <div className="px-1 text-xs text-slate-500">
                  <p>
                    פורסם ע&quot;י {business.seller.fullName} ({business.seller.email})
                  </p>
                  <p>מקור הגעה: {trafficSourceLabel(business)}</p>
                  <p>
                    איש קשר{contact.isCustom ? " (פרטים ייעודיים למודעה)" : ""}: {contact.name} ·{" "}
                    <span dir="ltr">{contact.email}</span>
                    {contact.phone && (
                      <>
                        {" · "}
                        <span dir="ltr">{contact.phone}</span>
                      </>
                    )}
                  </p>
                  {business.verificationDocuments.length > 0 && (
                    <div className="mt-1">
                      <p>מסמכים לאימות מחזור ({business.verificationDocuments.length}):</p>
                      <ul className="mt-0.5 flex flex-col gap-0.5">
                        {business.verificationDocuments.map((doc) => (
                          <li key={doc.id}>
                            <a
                              href={`/api/verification-documents/${doc.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-700 underline hover:text-brand-800"
                              dir="auto"
                            >
                              {doc.fileName}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
