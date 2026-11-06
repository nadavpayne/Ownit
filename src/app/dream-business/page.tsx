import type { Metadata } from "next";
import { socialMetadata } from "@/lib/seo/social";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getCategoryGroups, getCities, getUserSavedSearches } from "@/lib/queries";
import { formatPrice } from "@/lib/format";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { DreamBusinessForm } from "@/components/business/DreamBusinessForm";
import { DeleteSavedSearchButton } from "@/components/business/DeleteSavedSearchButton";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";

const TITLE = "התראה על עסק חדש";
const DESCRIPTION = "ספרו לנו איזה עסק אתם מחפשים: תחום, עיר ותקציב. נעדכן אתכם במייל כשעולה ב-Ownit עסק למכירה שמתאים לכם.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/dream-business" }),
  alternates: { canonical: "/dream-business" },
};

export default async function DreamBusinessPage() {
  const session = await auth();

  const [cities, categoryGroups, savedSearches] = await Promise.all([
    getCities(),
    getCategoryGroups(),
    session?.user ? getUserSavedSearches(session.user.id) : Promise.resolve([]),
  ]);

  return (
    <div>
      {/* Same photo header as the home page and /businesses */}
      <div className="relative overflow-hidden py-8 text-center text-white md:py-10">
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
        <div className="relative">
          <h1 className={`mx-auto max-w-2xl px-4 text-2xl font-extrabold md:text-4xl ${HERO_TITLE_SHADOW}`}>
            חיפשת עסק מסוים ולא מצאת?
          </h1>
          <p className={`mx-auto mt-2 max-w-2xl px-4 text-white/90 ${HERO_TITLE_SHADOW}`}>
            תזינו כאן את פרטי העסק המבוקש, וברגע שיתווסף עסק שעונה על הפרטים שביקשתם — תקבלו הודעה
            במייל מיד.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 pb-12 pt-8">
        <DreamBusinessForm cities={cities} categoryGroups={categoryGroups} />

        {!session?.user && (
          <p className="mt-4 text-sm text-slate-500">
            שימו לב: כדי שנדע לאיזה מייל לשלוח לכם עדכון, תתבקשו לפתוח משתמש (חינם, פחות מדקה) לאחר
            מילוי הפרטים.
          </p>
        )}

        {savedSearches.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-lg font-bold text-slate-900">עסקי החלומות השמורים שלך</h2>
            <div className="flex flex-col gap-3">
              {savedSearches.map((search) => (
                <div
                  key={search.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap gap-2 text-sm">
                    {search.city && <span className="rounded-full bg-slate-100 px-3 py-1">{search.city.name}</span>}
                    {search.group && (
                      <span className="rounded-full bg-slate-100 px-3 py-1">{search.group.name}</span>
                    )}
                    {search.category && (
                      <span className="rounded-full bg-slate-100 px-3 py-1">{search.category.name}</span>
                    )}
                    {search.type && (
                      <span className="rounded-full bg-slate-100 px-3 py-1">{BUSINESS_TYPE_LABELS[search.type]}</span>
                    )}
                    {(search.minPrice != null || search.maxPrice != null) && (
                      <span className="rounded-full bg-slate-100 px-3 py-1">
                        {search.minPrice != null ? formatPrice(Number(search.minPrice)) : "0"}
                        {" - "}
                        {search.maxPrice != null ? formatPrice(Number(search.maxPrice)) : "ומעלה"}
                      </span>
                    )}
                    {!search.city && !search.group && !search.category && !search.type && search.minPrice == null && (
                      <span className="text-slate-500">כל העסקים</span>
                    )}
                  </div>
                  <DeleteSavedSearchButton id={search.id} />
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="mt-10 text-center text-sm text-slate-500">
          רוצים לדפדף בעסקים הקיימים במקום?{" "}
          <Link href="/businesses" className="text-brand-600 hover:underline">
            לצפייה בכל העסקים
          </Link>
        </p>
      </div>
    </div>
  );
}
