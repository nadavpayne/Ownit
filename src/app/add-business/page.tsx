import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getComparablesByGroup } from "@/lib/valuationQueries";
import { AddBusinessWizard } from "@/components/business/AddBusinessWizard";
import { isDirectUploadEnabled } from "@/lib/blobConfig";

export default async function AddBusinessPage() {
  // Open to everyone: a visitor who isn't signed in fills in the whole wizard and
  // signs up or in on its last screen (see AddBusinessWizard / PublishAuthStep)
  const session = await auth();

  const [categoryGroups, cities, comparables, currentUser] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    // For the valuation calculator on the price step
    getComparablesByGroup(),
    session?.user
      ? prisma.user.findUnique({
          where: { id: session.user.id },
          select: { fullName: true, email: true, phone: true },
        })
      : null,
  ]);

  return (
    <div>
      <div className="border-b border-slate-200 bg-white py-8 text-center">
        <h1 className="mx-auto max-w-2xl px-4 text-2xl font-extrabold text-slate-900 md:text-3xl">
          המקום הטוב ביותר למכור את העסק שלך
        </h1>
        <p className="mt-2 text-slate-500">הציגו את העסק לקונים רציניים – בלי לשלם עמלת תיווך</p>
        <p className="mx-auto mt-3 max-w-xl px-4 text-sm text-brand-700">
          ✓ עסקים שמצרפים מסמכים כספיים מקבלים תג &apos;מחזור מאומת&apos;, יותר חשיפה וסיכוי גבוה יותר להימכר.
        </p>
      </div>

      <AddBusinessWizard
        categoryGroups={categoryGroups}
        cities={cities}
        comparables={comparables}
        userFullName={currentUser?.fullName ?? session?.user?.name ?? ""}
        userEmail={currentUser?.email ?? session?.user?.email ?? ""}
        userPhone={currentUser?.phone ?? null}
        isSignedIn={!!session?.user}
        directUpload={isDirectUploadEnabled()}
      />
    </div>
  );
}
