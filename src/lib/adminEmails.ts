import { escapeHtml } from "@/lib/html";
import { formatPhone, formatPrice } from "@/lib/format";
import { button, layout, row, siteUrl, table } from "@/lib/leadEmails";

const TYPE_LABELS: Record<string, string> = {
  SALE: "עסק למכירה",
  PARTNERSHIP: "שותפות",
  FRANCHISE: "זכיינות",
  RENT: "עסק / שטח להשכרה",
};

/** To the Ownit admin, when someone submits a listing that's waiting for approval. */
export function adminNewListingEmail(listing: {
  id: string;
  title: string;
  type: string;
  price: { toString(): string };
  category: { name: string };
  city: { name: string };
  seller: { fullName: string; email: string; phone: string | null };
  documentCount: number;
}): { subject: string; html: string } {
  const base = siteUrl();
  const { seller } = listing;
  const rows = [
    row("עסק", escapeHtml(listing.title)),
    row("סוג", TYPE_LABELS[listing.type] ?? listing.type),
    row("קטגוריה", escapeHtml(listing.category.name)),
    row("עיר", escapeHtml(listing.city.name)),
    row("מחיר מבוקש", `&rlm;${formatPrice(listing.price)}`),
    row("מפרסם", escapeHtml(seller.fullName)),
    row("אימייל", `<a href="mailto:${escapeHtml(seller.email)}" style="color:#c2410c" dir="ltr">${escapeHtml(seller.email)}</a>`),
    ...(seller.phone ? [row("טלפון", `<span dir="ltr">${formatPhone(seller.phone)}</span>`)] : []),
    row("מסמכים לאימות מחזור", listing.documentCount > 0 ? `${listing.documentCount} — ממתינים לבדיקה` : "לא צורפו"),
  ];

  return {
    subject: `עסק חדש ממתין לאישור: ${listing.title}`,
    html: layout(
      "עסק חדש ממתין לאישור",
      `<p style="margin:0 0 16px">העסק עדיין לא מוצג באתר. אחרי שתאשרו אותו הוא יתפרסם.</p>
      ${table(rows)}
      ${button(`${base}/admin`, "לאישור עסקים")}
      <p style="margin:12px 0 0;font-size:14px"><a href="${base}/businesses/${listing.id}" style="color:#c2410c">צפייה במודעה</a></p>`
    ),
  };
}
