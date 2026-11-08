// Rule-of-thumb small-business valuation for the Ownit calculator.
//
// Value ≈ the owner's annual earnings (SDE: profit + the owner's own salary) × an
// industry multiple, cross-checked against an industry revenue multiple, then
// adjusted for the business's profile (city, age, trend, owner dependence, books).
//
// The multiples and city tiers are rules of thumb, not Israeli transaction data.
// Tune them here as Ownit accumulates real sale prices.

import type { TrendValue } from "@/lib/financials";

type Range = readonly [number, number];

/** Keyed by CategoryGroup.slug (see prisma/seed.ts). */
const MULTIPLES: Record<string, { earnings: Range; revenue: Range }> = {
  franchise: { earnings: [2.0, 3.0], revenue: [0.35, 0.6] },
  "attractions-leisure": { earnings: [2.0, 3.2], revenue: [0.45, 0.9] },
  "digital-software": { earnings: [2.5, 4.0], revenue: [0.5, 1.5] },
  transport: { earnings: [2.0, 3.0], revenue: [0.3, 0.6] },
  "clubs-bars": { earnings: [1.6, 2.5], revenue: [0.3, 0.5] },
  restaurants: { earnings: [1.5, 2.5], revenue: [0.25, 0.45] },
  "delivery-moving": { earnings: [2.0, 3.0], revenue: [0.3, 0.55] },
  "cleaning-maintenance": { earnings: [2.0, 3.0], revenue: [0.35, 0.65] },
  "kiosk-minimarket": { earnings: [1.5, 2.4], revenue: [0.15, 0.3] },
  "beauty-aesthetics": { earnings: [1.8, 2.8], revenue: [0.35, 0.65] },
  "clothing-stores": { earnings: [1.5, 2.4], revenue: [0.2, 0.4] },
  "clinic-medical": { earnings: [2.5, 3.8], revenue: [0.55, 0.95] },
  "business-opportunities": { earnings: [2.0, 3.0], revenue: [0.4, 0.75] },
  factories: { earnings: [3.0, 4.5], revenue: [0.45, 0.9] },
  "fitness-sports": { earnings: [2.0, 3.0], revenue: [0.45, 0.85] },
};

const DEFAULT_MULTIPLES = { earnings: [2.0, 3.0], revenue: [0.3, 0.6] } as const;

// When both are known, earnings drive the value and revenue is a sanity check
const EARNINGS_WEIGHT = 0.75;
// Total profile adjustment is kept within these bounds
const MIN_FACTOR = 0.6;
const MAX_FACTOR = 1.4;

export const AGE_OPTIONS = [
  { value: "UNDER_2", label: "פחות משנתיים" },
  { value: "FROM_2_TO_5", label: "2–5 שנים" },
  { value: "FROM_5_TO_10", label: "5–10 שנים" },
  { value: "OVER_10", label: "מעל 10 שנים" },
] as const;

export const OWNER_OPTIONS = [
  { value: "INDEPENDENT", label: "מתנהל גם בלעדיי" },
  { value: "PARTIAL", label: "מעורבות חלקית" },
  { value: "DEPENDENT", label: "תלוי בי לחלוטין" },
] as const;

export const DOCS_OPTIONS = [
  { value: "FULL", label: "דוחות מסודרים מרו״ח" },
  { value: "PARTIAL", label: "נתונים חלקיים" },
  { value: "NONE", label: "אין דוחות" },
] as const;

export type AgeValue = (typeof AGE_OPTIONS)[number]["value"];
export type OwnerValue = (typeof OWNER_OPTIONS)[number]["value"];
export type DocsValue = (typeof DOCS_OPTIONS)[number]["value"];

type Adjustment = { pct: number; label: string };

// Location premium by city — a rough proxy for commercial demand (rents, purchasing
// power, size of the buyer pool). Every City row must appear in exactly one tier.
export const CITY_TIERS: { pct: number; label: string; cities: readonly string[] }[] = [
  { pct: 0.2, label: "מיקום מבוקש במיוחד", cities: ["תל אביב-יפו"] },
  {
    pct: 0.1,
    label: "עיר מבוקשת",
    cities: [
      "רמת גן", "גבעתיים", "הרצליה", "רעננה", "רמת השרון", "כפר סבא", "הוד השרון",
      "קריית אונו", "גבעת שמואל", "ירושלים",
    ],
  },
  {
    pct: 0,
    label: "עיר מרכזית",
    cities: [
      "פתח תקווה", "ראשון לציון", "חולון", "בת ים", "בני ברק", "נתניה", "רחובות", "נס ציונה", "באר יעקב",
      "מודיעין-מכבים-רעות", "ראש העין", "יהוד-מונוסון", "אור יהודה", "חיפה", "מבשרת ציון",
    ],
  },
  {
    pct: -0.05,
    label: "עיר מחוץ למוקדי הביקוש",
    cities: [
      "אשדוד", "אשקלון", "באר שבע", "לוד", "רמלה", "יבנה", "כפר יונה", "חדרה", "עמק חפר",
      "פרדס חנה", "חריש", "בית שמש", "נשר", "טירת כרמל", "קריית אתא", "קריית ביאליק", "קריית ים",
      "קריית מוצקין", "יקנעם עילית", "אילת", "עכו", "נהריה", "כרמיאל", "עפולה", "נצרת",
      "נוף הגליל", "טבריה", "מעלה אדומים", "כפר קאסם", "אור עקיבא", "ראש פינה",
      "אורנית", "אלפי מנשה", "אלקנה", "אפרת", "אריאל", "בית אל", "בית אריה-עופרים", "גבעת זאב", "הר אדר", "יישובי בנימין", "יישובי גוש עציון", "יישובי שומרון", "קדומים", "קרני שומרון",
    ],
  },
  {
    pct: -0.12,
    label: "אזור פריפריה",
    cities: [
      "דימונה", "ערד", "נתיבות", "שדרות", "קריית גת", "קריית מלאכי", "קריית שמונה", "בית שאן",
      "מגדל העמק", "מעלות-תרשיחא", "צפת", "רהט", "ביתר עילית", "מודיעין עילית",
      "יישובי בקעת הירדן", "יישובי הר חברון", "מעלה אפרים", "עמנואל", "קריית ארבע",
    ],
  },
];

function cityAdjustment(city: string): Adjustment | undefined {
  const tier = CITY_TIERS.find((t) => t.cities.includes(city));
  return tier && { pct: tier.pct, label: `${tier.label} — ${city}` };
}

const AGE_ADJUSTMENTS: Record<AgeValue, Adjustment> = {
  UNDER_2: { pct: -0.15, label: "עסק צעיר — פחות משנתיים" },
  FROM_2_TO_5: { pct: -0.05, label: "ותק של 2–5 שנים" },
  FROM_5_TO_10: { pct: 0, label: "ותק של 5–10 שנים" },
  OVER_10: { pct: 0.05, label: "ותק של מעל 10 שנים" },
};

const TREND_ADJUSTMENTS: Record<TrendValue, Adjustment> = {
  GROWING: { pct: 0.1, label: "מגמת צמיחה" },
  STABLE: { pct: 0, label: "מגמה יציבה" },
  DECLINING: { pct: -0.15, label: "מגמת ירידה" },
};

const OWNER_ADJUSTMENTS: Record<OwnerValue, Adjustment> = {
  INDEPENDENT: { pct: 0.1, label: "העסק מתנהל גם בלי הבעלים" },
  PARTIAL: { pct: 0, label: "מעורבות חלקית של הבעלים" },
  DEPENDENT: { pct: -0.15, label: "תלות גבוהה בבעלים" },
};

const DOCS_ADJUSTMENTS: Record<DocsValue, Adjustment> = {
  FULL: { pct: 0.05, label: "דוחות כספיים מסודרים" },
  PARTIAL: { pct: 0, label: "נתונים כספיים חלקיים" },
  NONE: { pct: -0.05, label: "אין דוחות כספיים מסודרים" },
};

export type ValuationInput = {
  groupSlug: string;
  /** City name, as in the City table */
  city?: string;
  annualRevenue: number;
  /** Owner's monthly take including their own salary. Undefined = not provided. */
  monthlyProfit?: number;
  notProfitable?: boolean;
  age?: AgeValue;
  trend?: TrendValue;
  owner?: OwnerValue;
  docs?: DocsValue;
  /** Stock sold on top of the business price. */
  inventory?: number;
};

export type ValuationResult = {
  low: number;
  high: number;
  inventory: number;
  method: "earnings" | "revenue" | "loss";
  annualProfit: number | null;
  /** Multiples after the profile adjustments */
  earningsMultiple: Range | null;
  revenueMultiple: Range;
  factors: Adjustment[];
  confidence: "high" | "medium" | "low";
  tips: string[];
};

/** Rounds to a "price-like" number: 1K steps under 100K, 5K under 1M, 10K above. */
function roundValue(value: number): number {
  const step = value < 100_000 ? 1_000 : value < 1_000_000 ? 5_000 : 10_000;
  return Math.max(step, Math.round(value / step) * step);
}

/** A single asking price from the estimate: the middle of the range, rounded like the range itself. */
export function suggestedPrice(result: Pick<ValuationResult, "low" | "high">): number {
  return roundValue((result.low + result.high) / 2);
}

/** Calculator's age bucket for a business that's `years` old. */
export function ageOptionForYears(years: number): AgeValue {
  if (years < 2) return "UNDER_2";
  if (years < 5) return "FROM_2_TO_5";
  if (years <= 10) return "FROM_5_TO_10";
  return "OVER_10";
}

export function estimateBusinessValue(input: ValuationInput): ValuationResult {
  const base = MULTIPLES[input.groupSlug] ?? DEFAULT_MULTIPLES;
  const revenue = input.annualRevenue;

  const factors = [
    input.city && cityAdjustment(input.city),
    input.age && AGE_ADJUSTMENTS[input.age],
    input.trend && TREND_ADJUSTMENTS[input.trend],
    input.owner && OWNER_ADJUSTMENTS[input.owner],
    input.docs && DOCS_ADJUSTMENTS[input.docs],
  ].filter((f): f is Adjustment => !!f && f.pct !== 0);

  const factor = Math.min(
    MAX_FACTOR,
    Math.max(MIN_FACTOR, factors.reduce((acc, f) => acc * (1 + f.pct), 1))
  );
  const revenueMultiple: Range = [base.revenue[0] * factor, base.revenue[1] * factor];

  let method: ValuationResult["method"];
  let earningsMultiple: Range | null = null;
  let annualProfit: number | null = null;
  let low: number;
  let high: number;

  if (input.notProfitable) {
    // No earnings to multiply: buyers pay for equipment, location and customer base
    method = "loss";
    low = revenue * base.revenue[0] * 0.4;
    high = revenue * base.revenue[0] * 0.8;
  } else if (input.monthlyProfit && input.monthlyProfit > 0) {
    method = "earnings";
    annualProfit = input.monthlyProfit * 12;
    earningsMultiple = [base.earnings[0] * factor, base.earnings[1] * factor];
    low = EARNINGS_WEIGHT * annualProfit * earningsMultiple[0] + (1 - EARNINGS_WEIGHT) * revenue * revenueMultiple[0];
    high = EARNINGS_WEIGHT * annualProfit * earningsMultiple[1] + (1 - EARNINGS_WEIGHT) * revenue * revenueMultiple[1];
  } else {
    method = "revenue";
    low = revenue * revenueMultiple[0];
    high = revenue * revenueMultiple[1];
  }

  let points = 0;
  if (method === "earnings") points += 2;
  if (input.docs === "FULL") points += 2;
  else if (input.docs === "PARTIAL") points += 1;
  if ([input.age, input.trend, input.owner].filter(Boolean).length >= 2) points += 1;
  const confidence = method === "loss" ? "low" : points >= 4 ? "high" : points >= 2 ? "medium" : "low";

  const tips: string[] = [];
  if (method === "revenue") {
    tips.push("הוסיפו את הרווח החודשי לבעלים — זה הנתון שהכי משפיע על השווי, וההערכה תהיה מדויקת הרבה יותר.");
  }
  if (method === "loss") {
    tips.push("כשהעסק לא רווחי, השווי נשען בעיקר על הציוד, המיקום וקהל הלקוחות. הצגת תוכנית להחזרת הרווחיות יכולה לעזור במשא ומתן.");
  }
  if (input.docs === "NONE" || input.docs === "PARTIAL") {
    tips.push("קונים מורידים מהמחיר כשאין דוחות מסודרים. העלאת מסמכים כספיים כשמפרסמים ב-Ownit מזכה בתג ״מחזור מאומת״.");
  }
  if (input.owner === "DEPENDENT") {
    tips.push("עסק שתלוי בבעלים שווה פחות. תיעוד תהליכים והכשרת עובד מפתח לפני המכירה יכולים להעלות את השווי.");
  }
  if (input.trend === "DECLINING") {
    tips.push("מגמת ירידה מורידה את השווי משמעותית. כדאי להסביר לקונים את הסיבות ומה אפשר לשפר.");
  }
  if (input.inventory) {
    tips.push("המלאי מתומחר בדרך כלל בנפרד, לפי שוויו בפועל ביום המסירה.");
  }

  low = roundValue(low);
  high = Math.max(low, roundValue(high));

  return {
    low,
    high,
    inventory: input.inventory ?? 0,
    method,
    annualProfit,
    earningsMultiple,
    revenueMultiple,
    factors,
    confidence,
    tips,
  };
}
