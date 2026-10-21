import { escapeHtml } from "@/lib/html";
import { formatPrice, type ListingPrice } from "@/lib/format";
import { button, layout, row, siteUrl, table } from "@/lib/leadEmails";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";

/** To the seller, when an admin approves their listing and it goes live. */
export function sellerListingApprovedEmail(listing: ListingPathData & {
  title: string;
  price: ListingPrice;
  seller: { fullName: string };
}): { subject: string; html: string } {
  const firstName = listing.seller.fullName.trim().split(/\s+/)[0] ?? "";
  const url = `${siteUrl()}${getListingPath(listing)}`;

  return {
    subject: `העסק שלך פורסם ב-Ownit: ${listing.title}`,
    html: layout(
      "העסק שלך אושר ופורסם 🎉",
      `<p style="margin:0 0 16px">שלום ${escapeHtml(firstName)},</p>
      <p style="margin:0 0 16px">בדקנו ואישרנו את המודעה שלך. מעכשיו היא מוצגת באתר וקונים יכולים למצוא אותה.</p>
      ${table([row("עסק", escapeHtml(listing.title)), row("מחיר מבוקש", `&rlm;${formatPrice(listing.price)}`)])}
      ${button(url, "לצפייה במודעה")}
      <p style="margin:24px 0 0;font-size:14px;color:#475569">כשקונה יתעניין בעסק, צוות Ownit יעבור על הפנייה ויעביר אותה אליך. אפשר להשיב למייל הזה בכל שאלה.</p>`
    ),
  };
}
