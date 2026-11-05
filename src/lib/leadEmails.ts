import { escapeHtml } from "@/lib/html";
import { formatPhone, formatPrice, type ListingPrice } from "@/lib/format";
import { trafficSourceLabel } from "@/lib/leadSource";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";

// Hebrew, RTL email bodies for the leads flow. Every value that came from a
// user (buyer details, listing title, admin notes) goes through escapeHtml.
// No server-only imports: the forward modal renders the same HTML as a preview.

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="he" dir="rtl">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;direction:rtl;text-align:right">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px">
      <h1 style="margin:0 0 16px;font-size:20px">${title}</h1>
      ${body}
      <p style="margin:24px 0 0;font-size:12px;color:#94a3b8">Ownit — המרקטפלייס לקנייה ומכירה של עסקים בישראל</p>
    </div>
  </body>
</html>`;
}

export function row(label: string, value: string): string {
  return `<tr><td style="padding:6px 0 6px 16px;color:#64748b;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0;font-weight:bold">${value}</td></tr>`;
}

export function table(rows: string[]): string {
  return `<table style="border-collapse:collapse;font-size:14px">${rows.join("")}</table>`;
}

function messageBlock(label: string, message: string | null): string {
  if (!message) return "";
  return `<p style="margin:16px 0 4px;color:#64748b">${label}</p>
    <p style="margin:0;padding:12px;background:#f1f5f9;border-radius:8px;white-space:pre-line">${escapeHtml(message)}</p>`;
}

export function button(href: string, text: string): string {
  return `<p style="margin:24px 0 0"><a href="${href}" style="display:inline-block;background:#ea580c;color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:10px;font-weight:bold;font-size:16px">${text}</a></p>`;
}

const yesNo = (v: boolean) => (v ? "כן" : "לא");

/** To the Ownit admin, on every new lead. */
export function adminNewLeadEmail(
  lead: {
    id: string;
    fullName: string;
    phone: string;
    email: string;
    message: string | null;
    newsletterOptIn: boolean;
    shareConsent: boolean;
    trafficReferrer: string | null;
    utmSource: string | null;
    utmCampaign: string | null;
  },
  listing: { listingNumber: number; title: string; price: ListingPrice }
) {
  const subject = `פנייה חדשה – מודעה ${listing.listingNumber} – ${listing.title}`;
  const body = `
    <p style="margin:0 0 12px">התקבלה פנייה חדשה על <strong>${escapeHtml(listing.title)}</strong> (${formatPrice(listing.price)}), מס' מודעה <strong>${listing.listingNumber}</strong>.</p>
    ${button(`${siteUrl()}/admin/leads/${lead.id}`, "לטיפול בפנייה ←")}
    <div style="height:20px"></div>
    ${table([
      row("מס' מודעה", String(listing.listingNumber)),
      row("שם", escapeHtml(lead.fullName)),
      row("טלפון", `<span dir="ltr">${escapeHtml(formatPhone(lead.phone))}</span>`),
      row("אימייל", `<span dir="ltr">${escapeHtml(lead.email)}</span>`),
      row("הסכמה להעברה למוכר", yesNo(lead.shareConsent)),
      row("עדכונים במייל", yesNo(lead.newsletterOptIn)),
      row("מקור", escapeHtml(trafficSourceLabel(lead))),
    ])}
    ${messageBlock("הודעה מהקונה:", lead.message)}`;
  return { subject, html: layout("פנייה חדשה מקונה", body) };
}

/** To the buyer, right after they submit. */
export function buyerConfirmationEmail(buyerName: string, listing: ListingPathData & { title: string }) {
  const subject = "פנייתך התקבלה — Ownit";
  const body = `
    <p style="margin:0 0 12px">שלום ${escapeHtml(buyerName)},</p>
    <p style="margin:0 0 12px">קיבלנו את הפנייה שלך לגבי <a href="${siteUrl()}${getListingPath(listing)}" style="color:#ea580c;font-weight:bold">${escapeHtml(listing.title)}</a>.</p>
    <p style="margin:0 0 12px">צוות Ownit יבדוק אותה ויחזור אליך תוך 24 שעות.</p>`;
  return { subject, html: layout("פנייתך התקבלה", body) };
}

/** To the buyer, the first time the admin forwards their lead to the seller. */
export function buyerLeadForwardedEmail(buyerName: string, listing: ListingPathData & { title: string }) {
  const subject = "פנייתך הועברה למוכר — Ownit";
  const body = `
    <p style="margin:0 0 12px">שלום ${escapeHtml(buyerName)},</p>
    <p style="margin:0 0 12px">הפנייה שלך לגבי <a href="${siteUrl()}${getListingPath(listing)}" style="color:#ea580c;font-weight:bold">${escapeHtml(listing.title)}</a> הועברה למוכר.</p>
    <p style="margin:0 0 12px">צוות Ownit יחבר ביניכם בהקדם.</p>
    <p style="margin:0 0 12px">יש שאלות? אפשר פשוט להשיב למייל הזה.</p>
    <p style="margin:0">בהצלחה,<br>צוות Ownit</p>`;
  return { subject, html: layout("פנייתך הועברה למוכר", body) };
}

export type ForwardEmailInput = {
  listing: ListingPathData & { title: string };
  sellerName: string;
  buyer: { fullName: string; phone: string; email: string };
  /** The buyer's message — the admin may edit it before sending */
  message: string;
  includeContact: boolean;
  personalNote: string;
  subject: string;
};

export const defaultForwardSubject = (listingTitle: string) => `קונה מתעניין בעסק שלך: ${listingTitle}`;

/** To the seller, when the admin forwards a lead. Also rendered as the modal's preview. */
export function sellerForwardedLeadEmail(input: ForwardEmailInput) {
  const { listing, buyer } = input;
  const note = input.personalNote.trim();
  const listingLink = `<a href="${siteUrl()}${getListingPath(listing)}" style="color:#ea580c;font-weight:bold">${escapeHtml(listing.title)}</a>`;
  const body = `
    <p style="margin:0 0 12px">שלום ${escapeHtml(input.sellerName)},</p>
    ${note ? `<p style="margin:0 0 16px;padding:12px;border-right:4px solid #ea580c;background:#fff7ed;white-space:pre-line">${escapeHtml(note)}</p>` : ""}
    <p style="margin:0 0 12px">צוות Ownit בדק פנייה של קונה שמתעניין ב${listingLink}, ומצא שהיא רלוונטית.</p>
    ${
      input.includeContact
        ? `${table([
            row("שם", escapeHtml(buyer.fullName)),
            row("טלפון", `<span dir="ltr">${escapeHtml(formatPhone(buyer.phone))}</span>`),
            row("אימייל", `<span dir="ltr">${escapeHtml(buyer.email)}</span>`),
          ])}`
        : table([row("שם הקונה", escapeHtml(buyer.fullName))])
    }
    ${messageBlock("הודעה מהקונה:", input.message.trim() || null)}
    <p style="margin:16px 0 0">${
      input.includeContact
        ? "מומלץ ליצור קשר עם הקונה בהקדם."
        : "צוות Ownit יחבר ביניכם בהמשך. אפשר להשיב למייל הזה עם שאלות."
    }</p>`;
  return { subject: input.subject.trim() || defaultForwardSubject(listing.title), html: layout("פנייה מקונה על העסק שלך", body) };
}

/** To the buyer, when the admin offers other listings. */
export function buyerSuggestionsEmail(
  buyerName: string,
  listings: (ListingPathData & { title: string; price: ListingPrice })[]
) {
  const subject = "עסקים נוספים שיכולים להתאים לך — Ownit";
  const items = listings
    .map(
      (l) => `<li style="margin:0 0 10px">
        <a href="${siteUrl()}${getListingPath(l)}" style="font-weight:bold;color:#ea580c">${escapeHtml(l.title)}</a><br>
        <span style="color:#64748b">${escapeHtml(l.city.name)} · ${formatPrice(l.price)}</span>
      </li>`
    )
    .join("");
  const body = `
    <p style="margin:0 0 12px">שלום ${escapeHtml(buyerName)},</p>
    <p style="margin:0 0 12px">תודה על הפנייה שלך ב-Ownit. בעקבותיה בחרנו עבורך עסקים נוספים שיכולים להתאים:</p>
    <ul style="padding:0 18px 0 0;margin:0">${items}</ul>
    <p style="margin:16px 0 0">אפשר להשאיר פנייה על כל אחד מהם ישירות מעמוד העסק.</p>`;
  return { subject, html: layout("עסקים שבחרנו עבורך", body) };
}
