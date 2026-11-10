import Link from "next/link";
import type { Crumb } from "@/lib/seo/jsonLd";

/** Visible breadcrumb trail: every step a link except the last (the current page). */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="פירורי לחם" className="mb-4 text-sm text-slate-500">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={crumb.path} className="flex min-w-0 items-center gap-1.5">
              {last ? (
                <span aria-current="page" className="truncate text-slate-700">{crumb.name}</span>
              ) : (
                <>
                  <Link href={crumb.path} className="hover:text-brand-600">{crumb.name}</Link>
                  <span aria-hidden="true">›</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
