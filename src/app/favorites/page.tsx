import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserFavoriteBusinesses } from "@/lib/queries";
import { BusinessCard } from "@/components/business/BusinessCard";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";

export const metadata: Metadata = { title: "המועדפים שלי", robots: { index: false } };

export default async function FavoritesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/favorites");

  const businesses = await getUserFavoriteBusinesses(session.user.id);

  return (
    <div>
      {/* Same photo header as the home page and /businesses */}
      <div className="relative overflow-hidden px-4 pb-8 pt-6 text-center text-white md:pb-12 md:pt-10">
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
        <div className="relative">
          <h1 className={`text-[26px] font-extrabold leading-tight md:text-4xl ${HERO_TITLE_SHADOW}`}>המועדפים שלי</h1>
          <p className={`mt-2 text-sm text-white/90 md:text-base ${HERO_TITLE_SHADOW}`}>העסקים שסימנת ב&quot;הוספה למועדפים&quot;</p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-12">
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
    </div>
  );
}
