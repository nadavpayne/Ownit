import Link from "next/link";
import { auth } from "@/lib/auth";
import { getCategoryGroups, getCities, getUserSavedSearches } from "@/lib/queries";
import { formatPrice } from "@/lib/format";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { DreamBusinessForm } from "@/components/business/DreamBusinessForm";
import { DeleteSavedSearchButton } from "@/components/business/DeleteSavedSearchButton";

export default async function DreamBusinessPage() {
  const session = await auth();

  const [cities, categoryGroups, savedSearches] = await Promise.all([
    getCities(),
    getCategoryGroups(),
    session?.user ? getUserSavedSearches(session.user.id) : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
        חיפשת עסק מסוים ולא מצאת?
      </h1>
      <p className="mt-2 text-slate-500">
        תזינו כאן את פרטי העסק המבוקש, וברגע שיתווסף עסק שעונה על הפרטים שביקשתם — תקבלו הודעה
        במייל מיד.
      </p>

      <div className="mt-8">
        <DreamBusinessForm cities={cities} categoryGroups={categoryGroups} />
      </div>

      {!session?.user && (
        <p className="mt-4 text-sm text-slate-400">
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
                    <span className="text-slate-400">כל העסקים</span>
                  )}
                </div>
                <DeleteSavedSearchButton id={search.id} />
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-10 text-center text-sm text-slate-400">
        רוצים לדפדף בעסקים הקיימים במקום?{" "}
        <Link href="/businesses" className="text-brand-600 hover:underline">
          לצפייה בכל העסקים
        </Link>
      </p>
    </div>
  );
}
