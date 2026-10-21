// Advertising plans for a listing. Prices include VAT. Change prices and labels here only.
// Billing is monthly for the committed period, then renews monthly at the same price
// until the seller turns auto-renew off.

export type Plan = {
  id: "MONTHS_3" | "MONTHS_6" | "MONTHS_12";
  months: number;
  /** ₪ per month, VAT included */
  monthlyPrice: number;
  /** Savings label on the plan card, if any */
  badge: string | null;
  /** The plan that gets the visual emphasis */
  highlighted?: boolean;
};

export const PLANS: readonly Plan[] = [
  { id: "MONTHS_3", months: 3, monthlyPrice: 99, badge: null },
  { id: "MONTHS_6", months: 6, monthlyPrice: 79, badge: "חיסכון של 20%" },
  { id: "MONTHS_12", months: 12, monthlyPrice: 59, badge: "הכי משתלם · חיסכון של 40%", highlighted: true },
];

export const DEFAULT_PLAN_ID: Plan["id"] = "MONTHS_6";

/** The "billing stops when it sells" promise: on the plan screen and confirmed by the seller's "העסק נמכר" button. */
export const SOLD_STOPS_BILLING = {
  title: "העסק נמכר? החיוב נעצר מיד",
  body: "משלמים רק עד שהעסק נמכר. גם אם בחרתם מסלול ל-12 חודשים והעסק נמכר אחרי 4 חודשים, תשלמו רק על 4 חודשים.",
  how: "לוחצים \"העסק נמכר\" בעמוד \"העסקים שלי\": החיוב החודשי נעצר, והעסק עובר לרשימת \"עסקים שנמכרו לאחרונה\".",
} as const;

/** What every plan includes, listed under the plan cards. */
export const PLAN_INCLUDES = ["מודעה באתר Ownit", "הפניות של קונים עוברות דרך Ownit", "דוח פניות חודשי"] as const;

/** The plan with this id, or undefined for an unknown id (ids arrive from URLs and forms). */
export function getPlan(id: string | null | undefined): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

/** Total paid over the commitment period. */
export const planTotal = (plan: Plan) => plan.monthlyPrice * plan.months;

/** "6 חודשים" (and "חודש אחד" for 1). */
export const monthsLabel = (months: number) => (months === 1 ? "חודש אחד" : `${months} חודשים`);

/**
 * When the commitment ends: `months` calendar months after `start`, clamped to the
 * last day of a shorter month (31 Jan + 1 month = 28/29 Feb).
 */
export function commitmentEnd(start: Date, months: number): Date {
  const end = new Date(start);
  const day = end.getDate();
  end.setDate(1);
  end.setMonth(end.getMonth() + months);
  const lastDay = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  end.setDate(Math.min(day, lastDay));
  return end;
}
