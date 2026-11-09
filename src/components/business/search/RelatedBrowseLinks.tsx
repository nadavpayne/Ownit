import Link from "next/link";
import type { BrowseLinkGroup } from "@/lib/seo/browseLinks";

/** Under a category / city page's results: titled rows of links to its neighbouring landing pages. */
export function RelatedBrowseLinks({ groups }: { groups: BrowseLinkGroup[] }) {
  if (groups.length === 0) return null;
  return (
    <nav aria-label="דפים קשורים" className="mx-auto max-w-6xl space-y-6 px-4 pb-12">
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 text-lg font-bold text-slate-800">{group.title}</h2>
          <ul className="flex flex-wrap gap-2">
            {group.links.map((link) => (
              <li key={link.path}>
                <Link
                  href={link.path}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-brand-500 hover:text-brand-700"
                >
                  {link.name}
                  <span className="text-xs font-normal text-slate-400">({link.count})</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}
