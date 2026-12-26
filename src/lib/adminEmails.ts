import { escapeHtml } from "@/lib/html";
import { formatPhone, formatPrice, type ListingPrice } from "@/lib/format";
import { button, layout, row, siteUrl, table } from "@/lib/leadEmails";
import { trafficSourceLabel } from "@/lib/leadSource";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";
import { getPricingPlan, installmentsLabel, MANUAL_BENEFITS, priceLabel } from "@/lib/pricing";

const TYPE_LABELS: Record<string, string> = {
  SALE: "עסק למכירה",
  PARTNERSHIP: "שותפות",
  FRANCHISE: "זכיינות",
  RENT: "עסק / שטח להשכרה",
};

export type ListingChange = { label: string; before: string; after: string };

/**
 * To the Ownit admin, when a seller edits a live listing (it stays live, so the
 * admin can check the change and reject it if needed) or resubmits a rejected one.
 */
export function adminListingEditedEmail(listing: ListingPathData & {
  title: string;
  resubmitted: boolean;
  seller: { fullName: string; email: string };
  changes: ListingChange[];
}): { subject: string; html: string } {
  const base = siteUrl();
  const value = (text: string) => (text ? escapeHtml(text) : "<span style=\"color:#94a3b8\">ריק</span>");
  const rows = listing.changes.map((c) =>
    row(
      escapeHtml(c.label),
      `<span style="color:#94a3b8;text-decoration:line-through">${value(c.before)}</span><br>${value(c.after)}`
    )
  );
  const intro = listing.resubmitted
    ? "המודעה נדחתה קודם, והמפרסם עדכן אותה. היא ממתינה שוב לאישור."
    : "המודעה נשארת מפורסמת עם השינויים. אם משהו לא תקין, אפשר לתקן אותה, או להסיר אותה מהאתר בכפתור \"הסרה מהאתר\" בעמוד המודעה.";

  return {
    subject: listing.resubmitted ? `עסק עודכן וממתין לאישור חוזר: ${listing.title}` : `מודעה פעילה עודכנה: ${listing.title}`,
    html: layout(
      listing.resubmitted ? "עסק עודכן וממתין לאישור" : "מודעה פעילה עודכנה",
      `<p style="margin:0 0 16px">${intro}</p>
      ${table([row("מפרסם", `${escapeHtml(listing.seller.fullName)} · <span dir="ltr">${escapeHtml(listing.seller.email)}</span>`), ...rows])}
      ${button(`${base}${getListingPath(listing)}`, "צפייה במודעה")}
      <p style="margin:12px 0 0;font-size:14px"><a href="${base}/my-businesses/${listing.id}/edit" style="color:#c2410c">עריכת המודעה</a> (גם מנהלים יכולים לערוך)</p>`
    ),
  };
}

/** To the Ownit admin, when someone submits a listing that's waiting for approval. */
export function adminNewListingEmail(listing: {
  id: string;
  listingNumber: number;
  title: string;
  type: string;
  price: ListingPrice;
  category: { name: string; slug: string };
  city: { name: string };
  seller: { fullName: string; email: string; phone: string | null };
  documentCount: number;
  trafficReferrer: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  tier: string;
  planAmount: number | null;
  planInstallments: number | null;
}): { subject: string; html: string } {
  const base = siteUrl();
  const { seller } = listing;
  const plan = getPricingPlan(listing.tier);
  const planName = plan?.name ?? listing.tier;
  const manual = plan ? MANUAL_BENEFITS[plan.id] : [];
  const planPrice =
    listing.planAmount == null
      ? ""
      : ` · ${priceLabel(listing.planAmount)}${listing.planAmount > 0 && listing.planInstallments ? ` (${installmentsLabel(listing.planInstallments)})` : ""}`;
  const rows = [
    row("מסלול", `<strong>${escapeHtml(planName)}</strong>&rlm;${planPrice}`),
    ...(manual.length > 0 ? [row("לביצוע ידני", manual.map(escapeHtml).join("<br>"))] : []),
    row("עסק", escapeHtml(listing.title)),
    row("סוג", TYPE_LABELS[listing.type] ?? listing.type),
    row("קטגוריה", escapeHtml(listing.category.name)),
    row("עיר", escapeHtml(listing.city.name)),
    row("מחיר מבוקש", `&rlm;${formatPrice(listing.price)}`),
    row("מפרסם", escapeHtml(seller.fullName)),
    row("אימייל", `<a href="mailto:${escapeHtml(seller.email)}" style="color:#c2410c" dir="ltr">${escapeHtml(seller.email)}</a>`),
    ...(seller.phone ? [row("טלפון", `<span dir="ltr">${formatPhone(seller.phone)}</span>`)] : []),
    row("מסמכים לאימות מחזור", listing.documentCount > 0 ? `${listing.documentCount} — ממתינים לבדיקה` : "לא צורפו"),
    row("מקור הגעה", escapeHtml(trafficSourceLabel(listing))),
  ];

  return {
    subject: `עסק חדש ממתין לאישור (${planName}): ${listing.title}`,
    html: layout(
      "עסק חדש ממתין לאישור",
      `<p style="margin:0 0 16px">העסק עדיין לא מוצג באתר. אחרי שתאשרו אותו הוא יתפרסם.</p>
      ${table(rows)}
      ${button(`${base}/admin`, "לאישור עסקים")}
      <p style="margin:12px 0 0;font-size:14px"><a href="${base}${getListingPath(listing)}" style="color:#c2410c">צפייה במודעה</a></p>`
    ),
  };
}
