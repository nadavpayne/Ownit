import Link from "next/link";
import { getLeadStatusCounts, getLeads, getListingsWithLeads } from "@/lib/leadQueries";
import { formatDateTime, formatPhone, whatsappUrl } from "@/lib/format";
import { LEAD_STATUSES, LEAD_STATUS_COLORS, LEAD_STATUS_LABELS } from "@/lib/leads";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { MailIcon, PhoneIcon, WhatsAppIcon } from "@/components/admin/ContactIcons";
import { requireAdminPage } from "@/lib/adminGuard";
import { DeleteLeadButton } from "@/components/admin/LeadActions";
import { asQuizRecord } from "@/lib/quiz/record";

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const metadata = { title: "פניות" };

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();

  const params = await searchParams;
  const filters = {
    status: firstValue(params.status) ?? "",
    listingId: firstValue(params.listingId) ?? "",
    q: firstValue(params.q)?.trim() ?? "",
    sort: firstValue(params.sort) === "oldest" ? "oldest" : "",
  };

  const [leads, counts, listings] = await Promise.all([getLeads(filters), getLeadStatusCounts(), getListingsWithLeads()]);

  // Links keep every other filter and change one
  const withParams = (change: Partial<typeof filters>) => {
    const q = new URLSearchParams(Object.entries({ ...filters, ...change }).filter(([, v]) => v) as [string, string][]);
    const qs = q.toString();
    return qs ? `/admin/leads?${qs}` : "/admin/leads";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-5 text-2xl font-extrabold text-slate-900">פניות מקונים</h1>

      <div className="mb-5 flex flex-wrap gap-2">
        <StatusChip href={withParams({ status: "" })} active={!filters.status} label="הכל" count={counts.total} color="bg-slate-100 text-slate-700" />
        {LEAD_STATUSES.map((s) => (
          <StatusChip
            key={s}
            href={withParams({ status: s })}
            active={filters.status === s}
            label={LEAD_STATUS_LABELS[s]}
            count={counts[s]}
            color={LEAD_STATUS_COLORS[s]}
          />
        ))}
      </div>

      {/* Status is picked with the chips above; the key remounts the form so the
          fields show the current filter after a client-side navigation. */}
      <form
        key={`${filters.status}|${filters.listingId}|${filters.q}|${filters.sort}`}
        method="get"
        className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {filters.sort && <input type="hidden" name="sort" value={filters.sort} />}
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold text-slate-600">
          חיפוש
          <Input name="q" type="search" defaultValue={filters.q} placeholder="שם, טלפון או מייל" maxLength={100} />
        </label>
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold text-slate-600">
          עסק
          <Select name="listingId" defaultValue={filters.listingId}>
            <option value="">כל העסקים</option>
            {listings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </Select>
        </label>
        <Button type="submit">סינון</Button>
        <Link href="/admin/leads" className="py-3 text-sm font-medium text-slate-500 hover:text-slate-800">
          ניקוי
        </Link>
      </form>

      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-slate-500">
        <span>{leads.length} פניות</span>
        <Link href={withParams({ sort: filters.sort ? "" : "oldest" })} className="font-medium text-slate-600 hover:text-brand-700">
          {filters.sort ? "מהישנה לחדשה ↑" : "מהחדשה לישנה ↓"}
          <span className="ms-1 text-xs text-slate-400">(החלפה)</span>
        </Link>
      </div>

      {leads.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-400">
          אין פניות שתואמות את הסינון.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {leads.map((lead) => {
            const whatsapp = whatsappUrl(lead.phone);
            const waiting = lead.waitingTooLong;
            const checkSeller = lead.forwardedStale;
            return (
              // The name link stretches over the whole card; the contact links sit above it (z-10).
              <li
                key={lead.id}
                className="group relative flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:border-brand-400 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-slate-900">
                      <Link href={`/admin/leads/${lead.id}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-2xl">
                        {lead.fullName}
                      </Link>
                    </h2>
                    <p className="mt-0.5 truncate text-sm text-slate-500">{lead.listing?.title ?? (asQuizRecord(lead.quizResult) ? `מבחן התאמה · ${asQuizRecord(lead.quizResult)!.persona.name}` : "עסק שנמחק")}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${LEAD_STATUS_COLORS[lead.status]}`}>
                      {LEAD_STATUS_LABELS[lead.status]}
                    </span>
                    <span className="whitespace-nowrap text-xs text-slate-400" title={formatDateTime(lead.createdAt)}>
                      {formatDateTime(lead.createdAt)} · {lead.createdAgo}
                    </span>
                  </div>
                </div>

                {(waiting || checkSeller || lead.buyerListingCount > 1) && (
                  <div className="flex flex-wrap gap-2 text-xs font-semibold">
                    {waiting && <span className="rounded-full bg-red-100 px-2.5 py-1 text-red-700">ממתין לטיפול</span>}
                    {checkSeller && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">לבדוק עם המוכר</span>}
                    {lead.buyerListingCount > 1 && (
                      <span className="rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">פנה על {lead.buyerListingCount} עסקים</span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <ContactLink href={`tel:${lead.phone}`} label={`להתקשר ל-${lead.fullName}`}>
                    <PhoneIcon />
                    <span dir="ltr">{formatPhone(lead.phone)}</span>
                  </ContactLink>
                  {whatsapp && (
                    <ContactLink href={whatsapp} label={`וואטסאפ ל-${lead.fullName}`} external className="hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700">
                      <WhatsAppIcon />
                      וואטסאפ
                    </ContactLink>
                  )}
                  <ContactLink href={`mailto:${lead.email}`} label={`מייל ל-${lead.fullName}`}>
                    <MailIcon />
                    <span dir="ltr" className="truncate">
                      {lead.email}
                    </span>
                  </ContactLink>
                </div>

                {lead.message ? (
                  <p className="line-clamp-3 whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">{lead.message}</p>
                ) : (
                  <p className="text-sm text-slate-400">לא נכתבה הודעה</p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1 text-xs">
                  {lead.userId && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">משתמש רשום</span>}
                  {lead.newsletterOptIn && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">אישר/ה עדכונים</span>}
                  <span className="ms-auto text-sm font-semibold text-brand-700 group-hover:underline">לטיפול בפנייה ←</span>
                  <DeleteLeadButton leadId={lead.id} name={lead.fullName} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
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
      className={`relative z-10 inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors ${className}`}
    >
      {children}
    </a>
  );
}

function StatusChip({ href, active, label, count, color }: { href: string; active: boolean; label: string; count: number; color: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-shadow ${color} ${
        active ? "ring-2 ring-brand-500 ring-offset-1" : "hover:ring-1 hover:ring-slate-300"
      }`}
    >
      {label}
      <span className="rounded-full bg-white/70 px-1.5 text-xs">{count}</span>
    </Link>
  );
}
