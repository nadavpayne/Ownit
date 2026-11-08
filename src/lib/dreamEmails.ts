import { escapeHtml } from "@/lib/html";
import { formatPrice, type ListingPrice } from "@/lib/format";
import { layout, siteUrl } from "@/lib/leadEmails";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";

type Listing = ListingPathData & { title: string; price: ListingPrice };

/** To a buyer: listings the admin picked for their dream business (saved search). */
export function dreamMatchesEmail(buyerName: string, listings: Listing[]) {
  const subject = "עסקים שמתאימים לעסק החלומות שלך — Ownit";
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
    <p style="margin:0 0 12px">מצאנו עסקים שמתאימים למה שחיפשת ב"עסק החלומות" שלך ב-Ownit:</p>
    <ul style="padding:0 18px 0 0;margin:0">${items}</ul>
    <p style="margin:16px 0 0">אפשר להשאיר פנייה על כל אחד מהם ישירות מעמוד העסק, ונעביר אותה לבעלים.</p>`;
  return { subject, html: layout("עסקים שמתאימים לך", body) };
}
