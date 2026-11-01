import Link from "next/link";
import { formatDateTime, formatPhone, whatsappUrl } from "@/lib/format";
import { trafficSourceLabel } from "@/lib/leadSource";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";
import { getUserCounts, getUsers, USER_ROLE_COLORS, USER_ROLE_LABELS, USER_ROLES, type AdminUser } from "@/lib/userQueries";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { MailIcon, WhatsAppIcon } from "@/components/admin/ContactIcons";
import { CopyPhoneButton, DeleteUserButton } from "@/components/admin/UserActions";
import { requireAdminPage } from "@/lib/adminGuard";

type Activity = { text: string; color: string; listings?: (ListingPathData & { title: string })[] };

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const metadata = { title: "משתמשים" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();

  const params = await searchParams;
  const filters = { role: firstValue(params.role) ?? "", q: firstValue(params.q)?.trim() ?? "" };
  const [users, counts] = await Promise.all([getUsers(filters), getUserCounts()]);

  const withParams = (change: Partial<typeof filters>) => {
    const q = new URLSearchParams(Object.entries({ ...filters, ...change }).filter(([, v]) => v) as [string, string][]);
    const qs = q.toString();
    return qs ? `/admin/users?${qs}` : "/admin/users";
  };
  const exportHref = `/admin/users/export${withParams({}).replace("/admin/users", "")}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900">משתמשים</h1>
        <a href={exportHref} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-brand-500 hover:text-brand-700">
          הורדה לאקסל (CSV)
        </a>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <RoleChip href={withParams({ role: "" })} active={!filters.role} label="הכל" count={counts.total} color="bg-slate-100 text-slate-700" />
        {USER_ROLES.map((role) => (
          <RoleChip
            key={role}
            href={withParams({ role })}
            active={filters.role === role}
            label={role === "ADMIN" ? "מנהלים" : role === "BUYER" ? "קונים" : "מוכרים"}
            count={counts[role]}
            color={USER_ROLE_COLORS[role]}
          />
        ))}
        <span className="self-center text-sm text-slate-500">· {counts.newThisWeek} הצטרפו השבוע</span>
      </div>

      <form key={`${filters.role}|${filters.q}`} method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        {filters.role && <input type="hidden" name="role" value={filters.role} />}
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold text-slate-600">
          חיפוש
          <Input name="q" type="search" defaultValue={filters.q} placeholder="שם, טלפון או מייל" maxLength={100} />
        </label>
        <Button type="submit">חיפוש</Button>
        <Link href="/admin/users" className="py-3 text-sm font-medium text-slate-500 hover:text-slate-800">
          ניקוי
        </Link>
      </form>

      <p className="mb-3 text-sm text-slate-500">
        {users.length} משתמשים{users.length === 500 ? " (מוצגים 500 האחרונים)" : ""}
      </p>

      {users.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">אין משתמשים שתואמים את החיפוש.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {users.map((user) => (
            <UserCard key={user.id} user={user} />
          ))}
        </ul>
      )}
    </div>
  );
}

function UserCard({ user }: { user: AdminUser }) {
  const whatsapp = user.phone ? whatsappUrl(user.phone) : null;
  const activity = [
    user.listings.total > 0 && {
      text: `פרסם ${user.listings.total === 1 ? "עסק אחד" : `${user.listings.total} עסקים`}${user.listings.pending ? ` (${user.listings.pending} ממתינים לאישור)` : ""}`,
      color: "bg-emerald-50 text-emerald-700",
      listings: user.listings.items,
    },
    user.inquiries > 0 && { text: `פנה על ${user.inquiries === 1 ? "עסק אחד" : `${user.inquiries} עסקים`}`, color: "bg-violet-50 text-violet-700" },
    user.savedSearches > 0 && { text: `${user.savedSearches} חיפושי "עסק החלומות"`, color: "bg-sky-50 text-sky-700" },
    user.favorites > 0 && { text: `${user.favorites} במועדפים`, color: "bg-amber-50 text-amber-800", listings: user.favoriteListings },
  ].filter((a): a is Activity => Boolean(a));

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900">{user.fullName}</h2>
          <p className="mt-0.5 text-xs text-slate-400">הצטרף/ה {formatDateTime(user.createdAt)}</p>
          <p className="mt-0.5 text-xs text-slate-400">מקור הגעה: {trafficSourceLabel(user)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${USER_ROLE_COLORS[user.role]}`}>
            {user.role === "ADMIN" ? USER_ROLE_LABELS.ADMIN : `נרשם כ${USER_ROLE_LABELS[user.role]}`}
          </span>
          {!user.emailVerifiedAt && <span className="whitespace-nowrap text-xs font-medium text-amber-700">המייל לא אומת</span>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {user.phone && <CopyPhoneButton phone={formatPhone(user.phone)} name={user.fullName} />}
        {whatsapp && (
          <ContactLink href={whatsapp} label={`וואטסאפ ל-${user.fullName}`} external className="hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700">
            <WhatsAppIcon />
            וואטסאפ
          </ContactLink>
        )}
        <ContactLink href={`mailto:${user.email}`} label={`מייל ל-${user.fullName}`}>
          <MailIcon />
          <span dir="ltr" className="truncate">
            {user.email}
          </span>
        </ContactLink>
      </div>

      {activity.length > 0 ? (
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {activity.map((a) => (
            <ActivityChip key={a.text} {...a} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">עדיין לא עשה/תה פעולה באתר</p>
      )}

      {user.role !== "ADMIN" && (
        <div className="mt-auto border-t border-slate-100 pt-3">
          <DeleteUserButton userId={user.id} name={user.fullName} listingCount={user.listings.total} />
        </div>
      )}
    </li>
  );
}

/** An activity badge. One that counts businesses opens a list of links to them. */
function ActivityChip({ text, color, listings }: Activity) {
  const chip = `rounded-full px-2.5 py-1 ${color}`;
  if (!listings?.length) return <span className={chip}>{text}</span>;
  return (
    <details className="open:w-full">
      <summary className={`inline-block cursor-pointer list-none [&::-webkit-details-marker]:hidden ${chip}`}>{text} ▾</summary>
      <ul className="mt-2 flex flex-col gap-1 ps-1 text-sm font-medium">
        {listings.map((listing) => (
          <li key={listing.id}>
            <Link href={getListingPath(listing)} className="text-brand-700 hover:underline">
              {listing.title}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

function RoleChip({ href, active, label, count, color }: { href: string; active: boolean; label: string; count: number; color: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${color} ${active ? "ring-2 ring-brand-500 ring-offset-1" : "opacity-80 hover:opacity-100"}`}
    >
      {label}
      <span className="rounded-full bg-white/70 px-1.5 text-xs text-slate-700">{count}</span>
    </Link>
  );
}

function ContactLink({
  href,
  label,
  external = false,
  className = "hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700",
  children,
}: {
  href: string;
  label: string;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors ${className}`}
    >
      {children}
    </a>
  );
}
