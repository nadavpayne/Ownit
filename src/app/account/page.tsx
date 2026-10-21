import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DeleteAccountForm } from "@/components/auth/DeleteAccountForm";

export const metadata: Metadata = { title: "החשבון שלי", robots: { index: false } };

const ROLE_LABELS = { BUYER: "קונה", SELLER: "מוכר/ת", ADMIN: "מנהל/ת" } as const;

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/account");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { fullName: true, email: true, phone: true, role: true, createdAt: true, passwordHash: true, _count: { select: { businesses: true, favorites: { where: { business: { status: { in: ["PUBLISHED", "SOLD"] } } } } } } },
  });
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">החשבון שלי</h1>

      <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm">
        <dt className="text-slate-500">שם</dt>
        <dd className="font-semibold text-slate-900">{user.fullName}</dd>
        <dt className="text-slate-500">אימייל</dt>
        <dd className="font-semibold text-slate-900" dir="ltr">{user.email}</dd>
        <dt className="text-slate-500">טלפון</dt>
        <dd className="font-semibold text-slate-900" dir="ltr">{user.phone ?? "—"}</dd>
        <dt className="text-slate-500">סוג חשבון</dt>
        <dd className="font-semibold text-slate-900">{ROLE_LABELS[user.role]}</dd>
        <dt className="text-slate-500">נרשמת ב-</dt>
        <dd className="font-semibold text-slate-900">{user.createdAt.toLocaleDateString("he-IL")}</dd>
      </dl>

      <Link
        href="/my-businesses"
        className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
      >
        <span>
          <span className="block font-bold text-slate-900">העסקים שלי</span>
          <span className="mt-1 block text-sm text-slate-500">
            {user._count.businesses > 0
              ? `${user._count.businesses === 1 ? "מודעה אחת" : `${user._count.businesses} מודעות`} · עריכה, סימון כנמכר ומחיקה`
              : "עדיין לא פרסמת עסקים"}
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-400">←</span>
      </Link>

      <Link
        href="/favorites"
        className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
      >
        <span>
          <span className="block font-bold text-slate-900">♡ המועדפים שלי</span>
          <span className="mt-1 block text-sm text-slate-500">
            {user._count.favorites > 0 ? `${user._count.favorites} עסקים שסימנת` : "עדיין לא סימנת עסקים"}
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-400">←</span>
      </Link>

      <section className="mt-12 rounded-2xl border border-red-200 bg-red-50/50 p-6">
        <h2 className="text-lg font-bold text-red-800">מחיקת החשבון</h2>
        <p className="mt-2 text-sm text-slate-700">
          המחיקה סופית ולא ניתן לבטל אותה. יימחקו פרטי החשבון,
          {user._count.businesses > 0 && ` ${user._count.businesses === 1 ? "העסק שפרסמת" : `${user._count.businesses} העסקים שפרסמת`} עם כל התמונות והמסמכים,`}
          {" "}המועדפים והתראות &quot;עסק החלומות&quot;. בפניות ששלחת לעסקים יימחקו השם, הטלפון, האימייל וההודעה.
        </p>
        {user.role === "ADMIN" ? (
          <p className="mt-4 text-sm font-semibold text-slate-700">חשבון ניהול לא נמחק מכאן, כדי שהאתר לא יישאר בלי מנהל.</p>
        ) : (
          <DeleteAccountForm confirmEmail={user.passwordHash ? null : user.email} />
        )}
      </section>
    </div>
  );
}
