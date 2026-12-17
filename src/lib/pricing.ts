// Seller pricing: three packages, each for 120 days (4 months), paid up front in up to 4 monthly
// installments, listed most expensive first (user, 17.12.2026). Prices include VAT. Every price, benefit and tag lives here; no component
// holds a number of its own. A price of 0 is a free plan (shown as "חינם", no payment page).

import { formatPrice } from "@/lib/format";

export type PlanId = "basic" | "featured" | "fast";
export type PlanBadge = "recommended" | "premium";

export type PricingPlan = {
  id: PlanId;
  name: string;
  /** ₪ for the whole period, VAT included */
  price: number;
  /** ₪ to renew for another period, VAT included */
  renewalPrice: number;
  durationDays: number;
  maxInstallments: number;
  /** Line above the benefits when the plan builds on the one below it */
  includesLine?: string;
  benefits: readonly string[];
  badge?: PlanBadge;
};

const DURATION_DAYS = 120;
// Paid plans: up to one payment per month of the period, shown per month on the plan cards
// (user, 17.12.2026). Was one payment only from 26.11.2026.
const MAX_INSTALLMENTS = 4;

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: "fast",
    name: "מכירה מהירה",
    price: 999,
    renewalPrice: 799,
    durationDays: DURATION_DAYS,
    maxInstallments: MAX_INSTALLMENTS,
    includesLine: "כל מה שבמודגש, ובנוסף:",
    benefits: [
      "2200% יותר חשיפה מהמסלול הבסיסי",
      "מקום קבוע בראש הרשימה ובדף הבית",
      "הופעה בעסקים נבחרים בדף הבית – 6 מקומות בלבד",
      "הקפצה יומית",
      "פוסט \"עסק השבוע\" באינסטגרם",
      "שליחה ישירה לקונים רשומים שמחפשים עסק מהסוג הזה",
    ],
    badge: "premium",
  },
  {
    id: "featured",
    name: "מודגש",
    price: 399,
    renewalPrice: 319,
    durationDays: DURATION_DAYS,
    maxInstallments: MAX_INSTALLMENTS,
    includesLine: "כל מה שבבסיסי, ובנוסף:",
    benefits: ["700% יותר חשיפה מהמסלול הבסיסי", "כרטיס מודגש בצבע ברשימת העסקים", "הופעה לפני המודעות הבסיסיות", "הקפצה שבועית לראש הרשימה"],
    badge: "recommended",
  },
  {
    id: "basic",
    name: "בסיסי",
    price: 0, // free since 06.12.2026 (was 199)
    renewalPrice: 0, // was 159
    durationDays: DURATION_DAYS,
    maxInstallments: 1, // nothing to pay
    benefits: ["מודעה באתר Ownit למשך 120 יום", "הפניות של קונים עוברות דרך Ownit", "דוח פניות חודשי"],
  },
];

export const DEFAULT_PLAN: PlanId = "featured";

export const BADGE_LABELS: Record<PlanBadge, string> = { recommended: "מומלץ", premium: "פרימיום" };

/** The plan with this id, or undefined for anything else (ids arrive from forms). */
export function getPricingPlan(id: unknown): PricingPlan | undefined {
  return PRICING_PLANS.find((p) => p.id === id);
}

/** "חינם" for a free plan, else the price ("‏399 ‏₪"). Use for every plan or renewal price shown. */
export const priceLabel = (price: number) => (price === 0 ? "חינם" : formatPrice(price));

/** A valid installment count for a plan (a whole number from 1 to its maximum), or undefined. */
export function parseInstallments(plan: PricingPlan, value: unknown): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= plan.maxInstallments ? n : undefined;
}

/** The price for one month of the period, e.g. 999 over 4 months = 249.75. */
export const monthlyPrice = (plan: PricingPlan) => Math.round((plan.price / Math.round(plan.durationDays / 30)) * 100) / 100;

/** "4 חודשים", for a plan's period. */
export const periodLabel = (plan: PricingPlan) => `${Math.round(plan.durationDays / 30)} חודשים`;

/** "תשלום אחד" / "3 תשלומים". */
export const installmentsLabel = (n: number) => (n === 1 ? "תשלום אחד" : `${n} תשלומים`);

/** When a plan bought at `start` ends. */
export function planEndDate(plan: PricingPlan, start: Date): Date {
  return new Date(start.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
}

/** When a paid listing goes live, as promised on /pricing and at checkout. */
export const GO_LIVE_TEXT = "המודעה עולה לאתר תוך 24 שעות מהתשלום, אחרי בדיקה קצרה של צוות Ownit.";

/** GO_LIVE_TEXT for one plan: a free plan has no payment, so its clock starts when the listing is sent. */
export const goLiveText = (plan: PricingPlan) =>
  plan.price === 0 ? "המודעה עולה לאתר תוך 24 שעות מהשליחה, אחרי בדיקה קצרה של צוות Ownit." : GO_LIVE_TEXT;

/** What Ownit charges for, and that it is not a party to the sale itself (on /pricing and in the terms). */
export const CHARGES_ONLY_FOR_ADS =
  "Ownit גובה תשלום רק על שירותי פרסום וקידום מודעות. עסקאות המכירה של העסקים עצמם מתבצעות ישירות בין הקונה למוכר, Ownit אינה צד להן ואינה מעבירה כספים בגינן.";

/** The ₪ amount of each payment, in agorot precision: equal payments, with any leftover agorot on the first. */
export function installmentAmounts(price: number, count: number): { first: number; rest: number } {
  const rest = Math.floor((price * 100) / count) / 100;
  return { first: Math.round((price - rest * (count - 1)) * 100) / 100, rest };
}

/** "₪333" or "₪66.33", for one payment. */
export const formatInstallment = (amount: number) =>
  new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

/** "3 תשלומים של ‏333 ₪", or with the leftover agorot: "תשלום ראשון של 66.34 ₪ ועוד 2 של 66.33 ₪". */
export function installmentBreakdown(price: number, count: number): string {
  if (count === 1) return `תשלום אחד של ${formatInstallment(price)}`;
  const { first, rest } = installmentAmounts(price, count);
  return first === rest
    ? `${count} תשלומים של ${formatInstallment(rest)}`
    : `תשלום ראשון של ${formatInstallment(first)} ועוד ${count - 1} של ${formatInstallment(rest)}`;
}
