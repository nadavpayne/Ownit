/** Plain number with thousands separators, e.g. 280000 → "280,000". */
export function formatNumber(value: number | string): string {
  return new Intl.NumberFormat("he-IL", { maximumFractionDigits: 0 }).format(Number(value));
}

/** A listing's price as stored: null when the seller chose not to disclose it */
export type ListingPrice = { toString(): string } | null;

/** Shown wherever a listing's price would be, when the seller didn't disclose it */
export const PRICE_ON_REQUEST = "מחיר לפי פנייה";

export function formatPrice(value: number | string | { toString(): string } | null | undefined): string {
  if (value == null) return PRICE_ON_REQUEST;
  const num = Number(value);
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    maximumFractionDigits: 0,
  }).format(num);
}

/** Israeli phone stored as digits, e.g. "0521234567" → "052-1234567". */
export function formatPhone(phone: string): string {
  if (/^0[57]\d{8}$/.test(phone)) return `${phone.slice(0, 3)}-${phone.slice(3)}`;
  if (/^0\d{8}$/.test(phone)) return `${phone.slice(0, 2)}-${phone.slice(2)}`;
  return phone;
}

/** wa.me link for an Israeli mobile (stored as 05XXXXXXXX); null for landlines. */
export function whatsappUrl(phone: string): string | null {
  return /^05\d{8}$/.test(phone) ? `https://wa.me/972${phone.slice(1)}` : null;
}

/** Date and time in Israel time, e.g. "12.10.2026, 09:41". */
export function formatDateTime(value: Date | string): string {
  return new Intl.DateTimeFormat("he-IL", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jerusalem",
  }).format(new Date(value));
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "לפני 5 שעות", "אתמול", "עכשיו". */
export function formatRelative(value: Date | string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat("he", { numeric: "auto" });
  for (const [unit, size] of RELATIVE_UNITS) {
    // Hebrew ICU data renders a single minute/hour as "לפני דקה (1)"; drop the "(1)"
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit).replace(/\s*\(1\)$/, "");
  }
  return "עכשיו";
}
