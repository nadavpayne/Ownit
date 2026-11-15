// Seller pricing: three packages, each for 90 days, paid once up front (in up to 3
// installments). Prices include VAT. Every price, benefit and tag lives here; no component
// holds a number of its own.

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

const DURATION_DAYS = 90;
const MAX_INSTALLMENTS = 3;

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: "basic",
    name: "בסיסי",
    price: 199,
    renewalPrice: 159,
    durationDays: DURATION_DAYS,
    maxInstallments: MAX_INSTALLMENTS,
    benefits: ["מודעה באתר Ownit למשך 90 יום", "הפניות של קונים עוברות דרך Ownit", "דוח פניות חודשי"],
  },
  {
    id: "featured",
    name: "מודגש",
    price: 399,
    renewalPrice: 319,
    durationDays: DURATION_DAYS,
    maxInstallments: MAX_INSTALLMENTS,
    includesLine: "כל מה שבבסיסי, ובנוסף:",
    benefits: ["כרטיס מודגש בצבע ברשימת העסקים", "הופעה לפני המודעות הבסיסיות", "הקפצה שבועית לראש הרשימה"],
    badge: "recommended",
  },
  {
    id: "fast",
    name: "מכירה מהירה",
    price: 999,
    renewalPrice: 799,
    durationDays: DURATION_DAYS,
    maxInstallments: MAX_INSTALLMENTS,
    includesLine: "כל מה שבמודגש, ובנוסף:",
    benefits: [
      "מקום קבוע בראש הרשימה ובדף הבית",
      "הופעה בעסקים נבחרים",
      "הקפצה יומית",
      "פוסט \"עסק השבוע\" באינסטגרם",
      "שליחה ישירה לקונים רשומים שמחפשים עסק מהסוג הזה",
      "שיחת ייעוץ אישית על התמחור והצגת העסק",
      "סינון פניות: מעבירים רק קונים רציניים",
    ],
    badge: "premium",
  },
];

export const DEFAULT_PLAN: PlanId = "featured";

export const BADGE_LABELS: Record<PlanBadge, string> = { recommended: "מומלץ", premium: "פרימיום" };

/** The plan with this id, or undefined for anything else (ids arrive from forms). */
export function getPricingPlan(id: unknown): PricingPlan | undefined {
  return PRICING_PLANS.find((p) => p.id === id);
}

/** A valid installment count for a plan (a whole number from 1 to its maximum), or undefined. */
export function parseInstallments(plan: PricingPlan, value: unknown): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= plan.maxInstallments ? n : undefined;
}

/** "3 חודשים", for a plan's period. */
export const periodLabel = (plan: PricingPlan) => `${Math.round(plan.durationDays / 30)} חודשים`;

/** "תשלום אחד" / "3 תשלומים". */
export const installmentsLabel = (n: number) => (n === 1 ? "תשלום אחד" : `${n} תשלומים`);

/** When a plan bought at `start` ends. */
export function planEndDate(plan: PricingPlan, start: Date): Date {
  return new Date(start.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
}

/** When a paid listing goes live, as promised on /pricing and at checkout. */
export const GO_LIVE_TEXT = "המודעה עולה לאתר תוך 24 שעות מהתשלום, אחרי בדיקה קצרה של צוות Ownit.";

/** What Ownit charges for, and that it is not a party to the sale itself (on /pricing and in the terms). */
export const CHARGES_ONLY_FOR_ADS =
  "Ownit גובה תשלום רק על שירותי פרסום וקידום מודעות. עסקאות המכירה של העסקים עצמם מתבצעות ישירות בין הקונה למוכר, Ownit אינה צד להן ואינה מעבירה כספים בגינן.";
