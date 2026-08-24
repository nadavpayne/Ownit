import Link from "next/link";
import { auth } from "@/lib/auth";
import { getUserSavedSearches } from "@/lib/queries";
import { formatPrice } from "@/lib/format";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { DeleteSavedSearchButton } from "@/components/business/DeleteSavedSearchButton";
import { Button } from "@/components/ui/Button";

function buildQuery(search: {
  cityId: string | null;
  categoryId: string | null;
  groupId: string | null;
  type: string | null;
  minPrice: unknown;
  maxPrice: unknown;
}) {
  const params = new URLSearchParams();
  if (search.cityId) params.set("cityId", search.cityId);
  if (search.categoryId) params.set("categoryId", search.categoryId);
  if (search.groupId) params.set("groupId", search.groupId);
  if (search.type) params.set("type", search.type);
  if (search.minPrice != null || search.maxPrice != null) {
    params.set("priceRange", `${search.minPrice ?? ""}-${search.maxPrice ?? ""}`);
  }
  return params.toString();
}

export default async function SavedSearchesPage() {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">כדי לראות חיפושים שמורים צריך להתחבר</h1>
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

  const searches = await getUserSavedSearches(session.user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">חיפושים שמורים</h1>
      <p className="mt-2 text-slate-500">
        נשלח לך מייל כשיתפרסם עסק חדש שתואם לאחד מהחיפושים שלך
      </p>

      {searches.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">
          אין לך עדיין חיפושים שמורים. לכו לדף{" "}
          <Link href="/businesses" className="text-brand-600 hover:underline">
            עסקים למכירה
          </Link>
          , סננו לפי מה שמעניין אתכם, ולחצו על &quot;שמירת חיפוש זה&quot;.
        </p>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {searches.map((search) => (
            <div
              key={search.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
            >
              <div className="flex flex-wrap gap-2 text-sm">
                {search.city && <span className="rounded-full bg-slate-100 px-3 py-1">{search.city.name}</span>}
                {search.group && <span className="rounded-full bg-slate-100 px-3 py-1">{search.group.name}</span>}
                {search.category && <span className="rounded-full bg-slate-100 px-3 py-1">{search.category.name}</span>}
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

              <div className="flex items-center gap-4">
                <Link
                  href={`/businesses?${buildQuery(search)}`}
                  className="text-sm font-medium text-brand-600 hover:underline"
                >
                  צפייה בתוצאות
                </Link>
                <DeleteSavedSearchButton id={search.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
