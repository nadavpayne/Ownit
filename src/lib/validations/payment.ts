import type { CardInput } from "../payments/types";

export type CardFields = { number: string; expiry: string; cvv: string; holderName: string; holderId: string };
export type CardFieldErrors = Partial<Record<keyof CardFields, string>>;

const digits = (s: string) => s.replace(/\D/g, "");

/** Luhn checksum, used by every card number. */
export function isValidCardNumber(number: string): boolean {
  if (!/^\d{13,19}$/.test(number)) return false;
  let sum = 0;
  for (let i = 0; i < number.length; i++) {
    let d = Number(number[number.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Israeli ID (ת"ז) check digit; shorter numbers are left-padded with zeros. */
export function isValidIsraeliId(id: string): boolean {
  if (!/^\d{5,9}$/.test(id)) return false;
  const padded = id.padStart(9, "0");
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(padded[i]) * ((i % 2) + 1);
    if (d > 9) d -= 9;
    sum += d;
  }
  return sum % 10 === 0;
}

/** "MM/YY" → { month, year }, or null if malformed or already expired at `now`. */
export function parseExpiry(expiry: string, now: Date): { month: number; year: number } | null {
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(expiry.trim());
  if (!m) return null;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return null;
  // A card is valid through the last day of its expiry month
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) return null;
  return { month, year };
}

/** Validates the payment form; Hebrew errors per field. Runs on the server (and mirrors on the client). */
export function parseCardFields(
  fields: CardFields,
  now = new Date()
): { ok: true; card: CardInput } | { ok: false; fieldErrors: CardFieldErrors } {
  const errors: CardFieldErrors = {};
  const number = digits(fields.number);
  const cvv = digits(fields.cvv);
  const holderId = digits(fields.holderId);
  const holderName = fields.holderName.trim().replace(/\s+/g, " ");
  const expiry = parseExpiry(fields.expiry, now);

  if (!isValidCardNumber(number)) errors.number = "מספר הכרטיס אינו תקין";
  if (!expiry) errors.expiry = "תוקף לא תקין (MM/YY)";
  if (!/^\d{3,4}$/.test(cvv)) errors.cvv = "CVV אמור להכיל 3 או 4 ספרות";
  if (holderName.length < 2 || holderName.length > 80) errors.holderName = "יש להזין את השם כפי שמופיע על הכרטיס";
  if (!isValidIsraeliId(holderId)) errors.holderId = "מספר תעודת הזהות אינו תקין";

  if (Object.keys(errors).length || !expiry) return { ok: false, fieldErrors: errors };
  return { ok: true, card: { number, expMonth: expiry.month, expYear: expiry.year, cvv, holderName, holderId } };
}
