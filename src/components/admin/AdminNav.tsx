"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "אישור עסקים" },
  { href: "/admin/leads", label: "פניות מקונים" },
  { href: "/admin/users", label: "משתמשים" },
  { href: "/admin/dream", label: "עסק החלומות" },
  { href: "/admin/views", label: "צפיות" },
  { href: "/admin/health", label: "בדיקת תקינות" },
];

export function AdminNav({ newLeads }: { newLeads: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="ניהול" className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl gap-1 px-4">
        {LINKS.map((link) => {
          const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${
                active ? "border-brand-600 text-brand-700" : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {link.label}
              {link.href === "/admin/leads" && newLeads > 0 && (
                <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">{newLeads}</span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
