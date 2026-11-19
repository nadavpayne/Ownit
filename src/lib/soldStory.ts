// The sold card's facts: how long the listing took to sell, the seller's message and its time.
// Pure functions, no UI; the card and the admin action use them.

/** The longest seller message the card shows (a WhatsApp message, not a review). */
export const SOLD_MESSAGE_MAX = 280;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whole days from the listing going up (its creation; approval isn't stored) to being marked
 * sold, at least 1. Null without a sale date or when the dates are out of order.
 */
export function daysToSell(createdAt: Date, soldAt: Date | null): number | null {
  if (!soldAt) return null;
  const ms = soldAt.getTime() - createdAt.getTime();
  if (ms < 0) return null;
  return Math.max(1, Math.round(ms / DAY_MS));
}

/** "נמכר תוך יום אחד" / "נמכר תוך 23 ימים". */
export function soldInLabel(days: number): string {
  return days === 1 ? "נמכר תוך יום אחד" : `נמכר תוך ${days} ימים`;
}

/** The message's time as WhatsApp shows it, in Israel time: "14:32". */
export function messageTime(at: Date): string {
  return at.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jerusalem" });
}

/**
 * Cleans a pasted seller message: trims it, keeps its line breaks, and rejects one that's too long.
 * Returns the text (null when empty, which clears the message) or an error.
 */
export function cleanSoldMessage(raw: string): { ok: true; text: string | null } | { ok: false; error: string } {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return { ok: true, text: null };
  if (text.length > SOLD_MESSAGE_MAX) return { ok: false, error: `ההודעה ארוכה מדי (עד ${SOLD_MESSAGE_MAX} תווים)` };
  return { ok: true, text };
}
