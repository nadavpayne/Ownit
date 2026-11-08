import Link from "next/link";
import { requireAdminPage } from "@/lib/adminGuard";
import { getDreamRequests, type DreamRequest } from "@/lib/dreamQueries";
import { formatDateTime, formatPhone, formatPrice } from "@/lib/format";
import { BUSINESS_TYPE_LABELS } from "@/lib/validations/business";
import { DreamMatchActions } from "@/components/admin/DreamMatchActions";

export const metadata = { title: "עסק החלומות" };

/** "עד ‏500,000 ‏₪", "‏300,000 ‏₪–‏1,000,000 ‏₪" or "כל מחיר". */
function priceRange(min: number | null, max: number | null): string {
  if (min != null && max != null) return `${formatPrice(min)}–${formatPrice(max)}`;
  if (max != null) return `עד ${formatPrice(max)}`;
  if (min != null) return `מ-${formatPrice(min)}`;
  return "כל מחיר";
}

/** What the buyer asked for, one chip per field; empty fields read as "any". */
function criteriaChips(r: DreamRequest): string[] {
  return [
    r.city ?? "כל הארץ",
    r.category ?? r.group ?? "כל התחומים",
    r.type ? BUSINESS_TYPE_LABELS[r.type] ?? r.type : "כל הסוגים",
    priceRange(r.minPrice, r.maxPrice),
  ];
}

export default async function AdminDreamPage() {
  await requireAdminPage();
  const requests = await getDreamRequests();
  const withMatches = requests.filter((r) => r.matches.some((m) => !m.sent)).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900">עסק החלומות</h1>
      <p className="mt-1 text-sm text-slate-500">
        {requests.length} בקשות · ל-{withMatches} מהן יש עסקים מתאימים שעוד לא נשלחו. עסק שמאושר באתר נשלח אוטומטית במייל לבקשות שמתאימות לו.
      </p>

      {requests.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">עדיין אין בקשות לעסק החלומות.</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {requests.map((r) => (
            <article key={r.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    <Link href={`/admin/users?q=${encodeURIComponent(r.user.email)}`} className="hover:text-brand-700">
                      {r.user.fullName}
                    </Link>
                  </h2>
                  <p className="text-xs text-slate-500">
                    <span dir="ltr">{r.user.email}</span>
                    {r.user.phone && (
                      <>
                        {" · "}
                        <span dir="ltr">{formatPhone(r.user.phone)}</span>
                      </>
                    )}
                  </p>
                </div>
                <p className="text-xs text-slate-400">
                  נשמר {formatDateTime(r.createdAt)}
                  {r.lastNotifiedAt && <span className="block">נשלח לאחרונה {formatDateTime(r.lastNotifiedAt)}</span>}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {criteriaChips(r).map((chip) => (
                  <span key={chip} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                    {chip}
                  </span>
                ))}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-slate-800">עסקים מתאימים ({r.matches.length})</p>
                <DreamMatchActions
                  searchId={r.id}
                  buyer={{ fullName: r.user.fullName, phone: r.user.phone }}
                  matches={r.matches.map((m) => ({ ...m, price: m.price == null ? null : String(m.price) }))}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
