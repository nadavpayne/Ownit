import { whatsappUrl } from "@/lib/format";

type Buyer = { fullName: string; phone: string; email: string; message: string };

/** A wa.me chat with a prepared message, or null when the number can't take WhatsApp (a landline). */
function chatWith(phone: string, text: string): string | null {
  const url = whatsappUrl(phone);
  return url && `${url}?text=${encodeURIComponent(text)}`;
}

/** Forwards an inquiry to the business owner: the buyer's details, which the buyer agreed to share. */
export function sellerForwardWhatsapp({
  sellerPhone,
  sellerName,
  listingTitle,
  listingUrl,
  buyer,
}: {
  sellerPhone: string;
  sellerName: string;
  listingTitle: string;
  listingUrl: string;
  buyer: Buyer;
}): string | null {
  const lines = [
    `שלום ${sellerName}, כאן צוות Ownit.`,
    `קיבלנו פנייה חדשה על העסק שלך "${listingTitle}":`,
    "",
    `שם: ${buyer.fullName}`,
    `טלפון: ${buyer.phone}`,
    `אימייל: ${buyer.email}`,
    ...(buyer.message.trim() ? [`הודעה: ${buyer.message.trim()}`] : []),
    "",
    "הקונה אישר שנעביר אליך את הפרטים. מומלץ לחזור אליו בהקדם.",
    listingUrl,
  ];
  return chatWith(sellerPhone, lines.join("\n"));
}

/** Opens a chat with the buyer about their inquiry, saying where it stands. */
export function buyerFollowUpWhatsapp({
  buyerPhone,
  buyerName,
  listingTitle,
  forwarded,
}: {
  buyerPhone: string;
  buyerName: string;
  listingTitle: string | null;
  forwarded: boolean;
}): string | null {
  const firstName = buyerName.trim().split(/\s+/)[0];
  const about = listingTitle ? ` לגבי "${listingTitle}"` : "";
  const status = forwarded
    ? "העברנו את הפרטים שלך לבעל העסק, והוא אמור ליצור איתך קשר."
    : "נשמח לעזור ולענות על כל שאלה.";
  return chatWith(buyerPhone, `שלום ${firstName}, כאן צוות Ownit. קיבלנו את הפנייה שלך${about}. ${status}`);
}
