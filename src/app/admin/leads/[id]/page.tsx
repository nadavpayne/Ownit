import Link from "next/link";
import { notFound } from "next/navigation";
import { adminEmail, isEmailConfigured } from "@/lib/email";
import { getBuyerHistory, getLeadById, getListingTitles, getSuggestableListings } from "@/lib/leadQueries";
import { resolveContact } from "@/lib/queries";
import { formatDateTime, formatPhone, formatPrice, formatRelative, whatsappUrl } from "@/lib/format";
import { LEAD_STATUS_COLORS, LEAD_STATUS_LABELS, REJECTION_REASON_LABELS } from "@/lib/leads";
import { describeUserAgent, trafficSourceLabel } from "@/lib/leadSource";
import { normalizeIsraeliPhoneAny } from "@/lib/validations/lead";
import { BUSINESS_STATUS_LABELS } from "@/lib/validations/business";
import { LeadActions, LeadNotes } from "@/components/admin/LeadActions";
import { MarkLeadOpened } from "@/components/admin/MarkLeadOpened";
import { requireAdminPage } from "@/lib/adminGuard";
import { getListingPath } from "@/lib/seo/slugs";
import { asQuizRecord } from "@/lib/quiz/record";
import { QuizLeadSummary } from "@/components/admin/QuizLeadSummary";
import { absoluteUrl } from "@/lib/seo/site";
import { buyerFollowUpWhatsapp, sellerForwardWhatsapp } from "@/lib/leadWhatsapp";

const ACTIVITY_LABELS = {
  CREATED: "הפנייה התקבלה",
  RESUBMITTED: "הקונה שלח את הפנייה שוב (הפרטים עודכנו)",
  STATUS_CHANGED: "שינוי סטטוס",
  LISTINGS_SUGGESTED: "הוצעו לקונה עסקים אחרים",
  FORWARDED: "הפנייה הועברה למוכר",
  RESENT: "הפנייה נשלחה שוב למוכר",
  NOTE_ADDED: "הערה פנימית עודכנה",
} as const;

export const metadata = { title: "פרטי פנייה" };

export default async function AdminLeadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();

  const { id } = await params;
  const lead = await getLeadById(id);
  if (!lead) notFound();

  const [suggestable, suggestedTitles, history] = await Promise.all([
    getSuggestableListings(lead.listingId),
    getListingTitles(lead.suggestedListingIds),
    getBuyerHistory(lead),
  ]);
  const buyerWhatsapp = whatsappUrl(lead.phone);
  const seller = lead.listing ? resolveContact(lead.listing) : null;
  const quiz = asQuizRecord(lead.quizResult);
  const sellerPhone = seller?.phone ? normalizeIsraeliPhoneAny(seller.phone) : null;
  // Prepared WhatsApp messages; the seller one only when the buyer agreed to share their details
  const buyerFollowUp = buyerFollowUpWhatsapp({
    buyerPhone: lead.phone,
    buyerName: lead.fullName,
    listingTitle: lead.listing?.title ?? null,
    forwarded: !!lead.forwardedAt,
  });
  const sellerForward =
    lead.shareConsent && lead.listing && seller && sellerPhone
      ? sellerForwardWhatsapp({
          sellerPhone,
          sellerName: seller.name,
          listingTitle: lead.listing.title,
          listingUrl: absoluteUrl(getListingPath(lead.listing)),
          buyer: { fullName: lead.fullName, phone: lead.phone, email: lead.email, message: lead.message ?? "" },
        })
      : null;
  const device = describeUserAgent(lead.userAgent);
  const utm = [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" / ");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {lead.status === "NEW" && <MarkLeadOpened leadId={lead.id} />}

      <Link href="/admin/leads" className="text-sm font-medium text-slate-500 hover:text-slate-800">
        → כל הפניות
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-extrabold text-slate-900">{lead.fullName}</h1>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${LEAD_STATUS_COLORS[lead.status]}`}>
          {LEAD_STATUS_LABELS[lead.status]}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        התקבלה {formatDateTime(lead.createdAt)} · {formatRelative(lead.createdAt)}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card title="פעולות">
            <LeadActions
              leadId={lead.id}
              status={lead.status}
              shareConsent={lead.shareConsent}
              forwardedAt={lead.forwardedAt?.toISOString() ?? null}
              whatsapp={buyerFollowUp}
              sellerWhatsapp={sellerForward}
              forward={
                lead.listing && seller
                  ? {
                      listing: { id: lead.listing.id, listingNumber: lead.listing.listingNumber, title: lead.listing.title, category: lead.listing.category, city: lead.listing.city },
                      buyer: { fullName: lead.fullName, phone: lead.phone, email: lead.email, message: lead.message ?? "" },
                      seller: { name: seller.name, email: seller.email || null },
                      adminEmail: adminEmail(),
                      emailConfigured: isEmailConfigured(),
                    }
                  : null
              }
              suggestable={suggestable.map((l) => ({ id: l.id, title: l.title, price: l.price?.toString() ?? null, city: l.city.name }))}
              alreadySuggested={lead.suggestedListingIds}
            />
          </Card>

          <Card title="פרטי הקונה">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              <Item label="טלפון">
                <a href={`tel:${lead.phone}`} dir="ltr" className="text-brand-700 hover:underline">
                  {formatPhone(lead.phone)}
                </a>
                {buyerWhatsapp && <WhatsAppLink href={buyerWhatsapp} />}
              </Item>
              <Item label="אימייל">
                <a href={`mailto:${lead.email}`} dir="ltr" className="break-all text-brand-700 hover:underline">
                  {lead.email}
                </a>
              </Item>
              <Item label="הסכמה להעברה למוכר">
                <Consent given={lead.shareConsent} at={lead.shareConsentAt} />
              </Item>
              <Item label="עדכונים במייל">
                <Consent given={lead.newsletterOptIn} />
              </Item>
              <Item label="משתמש רשום">{lead.user ? `${lead.user.fullName} (${lead.user.email})` : "לא — פנייה בלי התחברות"}</Item>
            </dl>
            {lead.message && (
              <div className="mt-4">
                <p className="text-xs text-slate-500">הודעה</p>
                <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-slate-800">{lead.message}</p>
              </div>
            )}
          </Card>

          {history.length > 0 && (
            <Card title={`פניות נוספות של הקונה (${history.length})`}>
              <ul className="divide-y divide-slate-100">
                {history.map((h) => (
                  <li key={h.id}>
                    <Link href={`/admin/leads/${h.id}`} prefetch={false} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm hover:text-brand-700">
                      <span className="font-semibold text-slate-900">{h.listing?.title ?? "עסק שנמחק"}</span>
                      <span className="text-slate-500">{formatDateTime(h.createdAt)}</span>
                      <span className={`ms-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEAD_STATUS_COLORS[h.status]}`}>
                        {LEAD_STATUS_LABELS[h.status]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="הערות פנימיות">
            <LeadNotes leadId={lead.id} initialNotes={lead.internalNotes ?? ""} />
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title={quiz && !lead.listing ? "מבחן התאמה" : "העסק"}>
            {lead.listing ? (
              <div className="flex flex-col gap-1 text-sm">
                <Link href={getListingPath(lead.listing)} className="font-semibold text-brand-700 hover:underline">
                  {lead.listing.title}
                </Link>
                <p className="text-slate-600">
                  {lead.listing.category.name} · {lead.listing.city.name}
                </p>
                <p className="font-semibold text-slate-900">{formatPrice(lead.listing.price)}</p>
                <p className="text-slate-500">{BUSINESS_STATUS_LABELS[lead.listing.status]}</p>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-500">המוכר</p>
                  {seller && (sellerPhone || seller.email) ? (
                    <div className="mt-1 flex flex-col gap-1">
                      <p className="font-medium text-slate-900">{seller.name}</p>
                      {sellerPhone && (
                        <p>
                          <a href={`tel:${sellerPhone}`} dir="ltr" className="text-brand-700 hover:underline">
                            {formatPhone(sellerPhone)}
                          </a>
                          {whatsappUrl(sellerPhone) && <WhatsAppLink href={whatsappUrl(sellerPhone)!} />}
                        </p>
                      )}
                      {seller.email && (
                        <a href={`mailto:${seller.email}`} dir="ltr" className="break-all text-brand-700 hover:underline">
                          {seller.email}
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-slate-500">אין פרטי קשר למוכר</p>
                  )}
                </div>
              </div>
            ) : quiz ? (
              <QuizLeadSummary record={quiz} />
            ) : (
              <p className="text-sm text-slate-500">העסק נמחק.</p>
            )}
          </Card>

          {(lead.forwardedAt || lead.rejectionReason || suggestedTitles.length > 0) && (
            <Card title="סיכום טיפול">
              <div className="flex flex-col gap-2 text-sm text-slate-700">
                {lead.forwardedAt && (
                  <p>
                    הועברה למוכר: {formatDateTime(lead.forwardedAt)}
                    {lead.forwardedBy ? ` · ע״י ${lead.forwardedBy.fullName}` : ""}
                    {lead.forwardedWithContact !== null && ` · פרטי קשר ${lead.forwardedWithContact ? "נכללו" : "לא נכללו"}`}
                  </p>
                )}
                {lead.rejectionReason && (
                  <p>
                    סיבת דחייה: {REJECTION_REASON_LABELS[lead.rejectionReason]}
                    {lead.rejectionNote ? ` — ${lead.rejectionNote}` : ""}
                  </p>
                )}
                {suggestedTitles.length > 0 && <p>עסקים שהוצעו: {suggestedTitles.map((t) => t.title).join(", ")}</p>}
              </div>
            </Card>
          )}

          <Card title="יומן פעולות">
            <ol className="flex flex-col gap-3 text-sm">
              {lead.activities.map((a) => (
                <li key={a.id} className="border-s-2 border-slate-200 ps-3">
                  <p className="font-medium text-slate-800">
                    {a.type === "STATUS_CHANGED" && a.toStatus
                      ? `${a.fromStatus ? LEAD_STATUS_LABELS[a.fromStatus] : ""} ← ${LEAD_STATUS_LABELS[a.toStatus]}`
                      : ACTIVITY_LABELS[a.type]}
                  </p>
                  {a.note && <p className="whitespace-pre-line text-slate-600">{a.note}</p>}
                  <p className="text-xs text-slate-400">
                    {formatDateTime(a.createdAt)}
                    {a.actor ? ` · ${a.actor.fullName}` : a.type === "CREATED" || a.type === "RESUBMITTED" ? " · הקונה" : ""}
                  </p>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="מקור">
            <dl className="flex flex-col gap-2 text-sm">
              <Item label="מקור">{trafficSourceLabel(lead)}</Item>
              {utm && (
                <Item label="UTM">
                  <span dir="ltr" className="break-all text-xs">
                    {utm}
                  </span>
                </Item>
              )}
              <Item label="נשלחה מהעמוד">
                {lead.listing ? (
                  <Link href={getListingPath(lead.listing)} className="text-brand-700 hover:underline">
                    {lead.listing.title}
                  </Link>
                ) : (
                  "—"
                )}
              </Item>
              <Item label="מכשיר">{device ?? "—"}</Item>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-base font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{children}</dd>
    </div>
  );
}

function Consent({ given, at }: { given: boolean; at?: Date | null }) {
  return given ? (
    <span className="text-emerald-700">
      אישר/ה{at ? <span className="text-xs font-normal text-slate-500"> · {formatDateTime(at)}</span> : null}
    </span>
  ) : (
    <span className="text-slate-500">לא אישר/ה</span>
  );
}

function WhatsAppLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="ms-3 text-sm font-semibold text-emerald-700 hover:underline">
      וואטסאפ
    </a>
  );
}
