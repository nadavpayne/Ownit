import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const metadata = { title: "התחברות או הרשמה" };

// Where the mobile header's account icon leads for signed-out visitors
export default async function JoinPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">ברוכים הבאים ל-Ownit</h1>
      <p className="mt-2 text-sm text-slate-500">התחברו או הירשמו כדי לפרסם עסק, לשמור מועדפים וליצור קשר עם מוכרים</p>

      <div className="mt-8 flex flex-col gap-3">
        <Link
          href="/register"
          className="flex min-h-13 items-center justify-between gap-3 rounded-xl bg-brand-600 px-5 py-3 text-white transition-colors hover:bg-brand-700 active:bg-brand-700"
        >
          <span className="text-base font-bold">הרשמה</span>
          {/* Bold, not just white: 13px on brand-600 is only 3.56:1 */}
          <span className="text-[13px] font-bold">אני חדש/ה כאן</span>
        </Link>
        <Link
          href="/login"
          className="flex min-h-13 items-center justify-between gap-3 rounded-xl bg-navy-50 px-5 py-3 text-navy-900 transition-colors hover:bg-navy-100 active:bg-navy-100"
        >
          <span className="text-base font-bold">התחברות</span>
          <span className="text-[13px] font-medium text-navy-500">כבר יש לי חשבון</span>
        </Link>
      </div>
    </div>
  );
}
