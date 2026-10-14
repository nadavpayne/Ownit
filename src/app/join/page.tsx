import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const metadata = { title: "התחברות או הרשמה - Ownit" };

// Where the mobile header's single "התחברות / הרשמה" button leads
export default async function JoinPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">ברוכים הבאים ל-Ownit</h1>
      <p className="mt-2 text-sm text-slate-500">התחברו או הירשמו כדי לפרסם עסק, לשמור מועדפים וליצור קשר עם מוכרים</p>

      <div className="mt-10 flex flex-col gap-4">
        <Link
          href="/login"
          className="flex flex-col items-center rounded-2xl border-2 border-brand-600 px-6 py-5 text-brand-700 transition-colors hover:bg-brand-50"
        >
          <span className="text-lg font-bold">התחברות</span>
          <span className="mt-1 text-sm text-slate-500">כבר יש לי חשבון</span>
        </Link>
        <Link
          href="/register"
          className="flex flex-col items-center rounded-2xl bg-brand-600 px-6 py-5 text-white transition-colors hover:bg-brand-700"
        >
          <span className="text-lg font-bold">הרשמה</span>
          <span className="mt-1 text-sm text-white/85">אני חדש/ה כאן</span>
        </Link>
      </div>
    </div>
  );
}
