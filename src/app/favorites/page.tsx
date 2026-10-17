import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserFavoriteBusinesses } from "@/lib/queries";
import { BusinessCard } from "@/components/business/BusinessCard";

export const metadata: Metadata = { title: "המועדפים שלי - Ownit" };

export default async function FavoritesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/favorites");

  const businesses = await getUserFavoriteBusinesses(session.user.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">המועדפים שלי</h1>
      <p className="mt-2 text-slate-500">העסקים שסימנת ב&quot;הוספה למועדפים&quot;</p>

      {businesses.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
          <p className="text-lg font-bold text-slate-800">עדיין אין עסקים במועדפים</p>
          <p className="mt-1 text-sm text-slate-500">בעמוד של כל עסק אפשר ללחוץ על &quot;♡ הוספה למועדפים&quot; והוא יופיע כאן</p>
          <Link
            href="/businesses"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            לצפייה בעסקים למכירה
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} rowOnMobile />
          ))}
        </div>
      )}
    </div>
  );
}
