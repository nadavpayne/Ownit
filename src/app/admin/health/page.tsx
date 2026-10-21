import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import type { HealthIssue } from "@/lib/healthCheck";
import { RunHealthCheckButton } from "@/components/admin/RunHealthCheckButton";
import { requireAdminPage } from "@/lib/adminGuard";

export const metadata = { title: "בדיקת תקינות" };

export default async function AdminHealthPage() {
  await requireAdminPage();

  const runs = await prisma.healthCheckRun.findMany({ orderBy: { startedAt: "desc" }, take: 20 });
  const latest = runs[0];
  const issues = (latest?.issues as HealthIssue[] | undefined) ?? [];

  // Errors first, then grouped by listing (site-wide issues on top)
  const groups = new Map<string, { businessId: string | null; title: string; issues: HealthIssue[] }>();
  for (const issue of [...issues].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1))) {
    const key = issue.businessId ?? "site";
    if (!groups.has(key)) groups.set(key, { businessId: issue.businessId, title: issue.title, issues: [] });
    groups.get(key)!.issues.push(issue);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">בדיקת תקינות עסקים</h1>
          <p className="mt-1 text-sm text-slate-500">
            כל העסקים נבדקים אוטומטית שלוש פעמים ביום (08:00, 14:00, 20:00): נתונים, תמונות והדף עצמו.
          </p>
        </div>
        <RunHealthCheckButton />
      </div>

      {!latest ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">עדיין לא בוצעה בדיקה.</p>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <span>
                בדיקה אחרונה: <b className="text-slate-900">{formatDateTime(latest.startedAt)}</b>
              </span>
              <span>{latest.businessCount} עסקים נבדקו</span>
              <span>{Math.round(latest.durationMs / 1000)} שניות</span>
            </div>
            {!latest.pagesChecked && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                האתר לא היה זמין בזמן הבדיקה, אז נבדקו רק הנתונים והתמונות — לא הדפים עצמם.
              </p>
            )}
            {issues.length === 0 ? (
              <p className="mt-4 flex items-center gap-2 text-lg font-bold text-emerald-600">✓ הכל תקין — לא נמצאו בעיות</p>
            ) : (
              <p className="mt-4 text-lg font-bold">
                {latest.errorCount > 0 && <span className="text-red-600">{latest.errorCount} שגיאות</span>}
                {latest.errorCount > 0 && latest.warningCount > 0 && <span className="text-slate-400"> · </span>}
                {latest.warningCount > 0 && <span className="text-amber-600">{latest.warningCount} אזהרות</span>}
              </p>
            )}
          </section>

          {groups.size > 0 && (
            <section className="mt-6 flex flex-col gap-3">
              {[...groups.values()].map((group) => (
                <div key={group.businessId ?? "site"} className="rounded-2xl border border-slate-200 bg-white p-4">
                  {/* Stored issues keep only the id: /businesses/{id} redirects to the listing's canonical URL */}
                  {group.businessId ? (
                    <Link href={`/businesses/${group.businessId}`} className="font-bold text-slate-900 hover:text-brand-700 hover:underline">
                      {group.title}
                    </Link>
                  ) : (
                    <p className="font-bold text-slate-900">{group.title}</p>
                  )}
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {group.issues.map((issue, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <span
                          className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                            issue.severity === "error" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {issue.severity === "error" ? "שגיאה" : "אזהרה"}
                        </span>
                        <span className="text-slate-700" dir="auto">{issue.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}

          <section className="mt-8">
            <h2 className="mb-3 text-lg font-bold text-slate-900">בדיקות אחרונות</h2>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2 text-start font-semibold">מתי</th>
                    <th className="px-4 py-2 text-start font-semibold">הופעלה</th>
                    <th className="px-4 py-2 text-start font-semibold">שגיאות</th>
                    <th className="px-4 py-2 text-start font-semibold">אזהרות</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id} className="border-t border-slate-100">
                      <td className="px-4 py-2 text-slate-700">{formatDateTime(run.startedAt)}</td>
                      <td className="px-4 py-2 text-slate-500">{run.trigger === "manual" ? "ידנית" : "אוטומטית"}</td>
                      <td className={`px-4 py-2 font-semibold ${run.errorCount > 0 ? "text-red-600" : "text-slate-400"}`}>{run.errorCount}</td>
                      <td className={`px-4 py-2 font-semibold ${run.warningCount > 0 ? "text-amber-600" : "text-slate-400"}`}>{run.warningCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
