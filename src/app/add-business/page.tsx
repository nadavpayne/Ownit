import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { AddBusinessWizard } from "@/components/business/AddBusinessWizard";
import { isDirectUploadEnabled } from "@/lib/blobConfig";
import { Button } from "@/components/ui/Button";

export default async function AddBusinessPage() {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">
          כדי לפרסם עסק צריך להתחבר קודם
        </h1>
        <p className="mt-2 text-slate-500">ההרשמה חינמית ולוקחת פחות מדקה</p>
        <div className="mt-6 flex gap-3">
          <Link href="/register">
            <Button>הרשמה</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline">התחברות</Button>
          </Link>
        </div>
      </div>
    );
  }

  const [categoryGroups, cities, currentUser] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { fullName: true, email: true, phone: true },
    }),
  ]);

  return (
    <div>
      <div className="border-b border-slate-200 bg-white py-8 text-center">
        <h1 className="mx-auto max-w-2xl px-4 text-2xl font-extrabold text-slate-900 md:text-3xl">
          המקום הטוב ביותר למכור את העסק שלך
        </h1>
        <p className="mt-2 text-slate-500">תגיע לעשרות קונים רלוונטיים בכל שבוע</p>
        <p className="mx-auto mt-3 max-w-xl px-4 text-sm text-brand-700">
          ✓ עסקים שמצרפים מסמכים כספיים מקבלים תג &apos;מחזור מאומת&apos;, יותר חשיפה וסיכוי גבוה יותר להימכר.
        </p>
      </div>

      <AddBusinessWizard
        categoryGroups={categoryGroups}
        cities={cities}
        userFullName={currentUser?.fullName ?? session.user.name ?? ""}
        userEmail={currentUser?.email ?? session.user.email ?? ""}
        userPhone={currentUser?.phone ?? null}
        directUpload={isDirectUploadEnabled()}
      />
    </div>
  );
}
