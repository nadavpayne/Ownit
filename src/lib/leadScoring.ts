import type { BudgetValue, FinancingValue, InquirerTypeValue, TimeframeValue } from "@/lib/leads";

// Lead score, 0–100. Computed once when the lead is created (and again if the
// same buyer resubmits). To tune it, change the weights below — nothing else
// in the app depends on the numbers.

// Budget vs. the listing's asking price
export const BUDGET_FITS = 35; // budget range reaches or exceeds the price
export const BUDGET_ONE_RANGE_BELOW = 15;
export const BUDGET_FAR_BELOW = 0;
export const BUDGET_NOT_ANSWERED = 5;

// Financing ready
export const FINANCING_YES = 25;
export const FINANCING_PARTIAL = 12;
export const FINANCING_NO = 0;
export const FINANCING_NOT_ANSWERED = 5;

// Purchase timeframe
export const TIMEFRAME_IMMEDIATE = 20;
export const TIMEFRAME_ONE_TO_THREE_MONTHS = 15;
export const TIMEFRAME_THREE_TO_SIX_MONTHS = 8;
export const TIMEFRAME_JUST_BROWSING = 0;
export const TIMEFRAME_NOT_ANSWERED = 3;

// Completeness
export const MESSAGE_BONUS = 10;
export const MESSAGE_MIN_CHARS = 20;
export const ALL_CHIPS_BONUS = 10;

/** Upper bound of each budget range, in order. ABOVE_3M has no ceiling. */
const BUDGET_CEILINGS: { value: BudgetValue; max: number }[] = [
  { value: "UP_TO_250K", max: 250_000 },
  { value: "FROM_250K_TO_500K", max: 500_000 },
  { value: "FROM_500K_TO_1M", max: 1_000_000 },
  { value: "FROM_1M_TO_3M", max: 3_000_000 },
  { value: "ABOVE_3M", max: Infinity },
];

export type LeadScoreInput = {
  /** null when the listing doesn't disclose its price: the budget can't be judged */
  listingPrice: number | null;
  budgetRange?: BudgetValue | null;
  financing?: FinancingValue | null;
  timeframe?: TimeframeValue | null;
  inquirerType?: InquirerTypeValue | null;
  message?: string | null;
};

function budgetPoints(budget: BudgetValue | null | undefined, price: number | null): number {
  if (!budget || price == null) return BUDGET_NOT_ANSWERED;
  const buyerIndex = BUDGET_CEILINGS.findIndex((r) => r.value === budget);
  // The range the asking price falls into
  const priceIndex = BUDGET_CEILINGS.findIndex((r) => price <= r.max);
  if (buyerIndex >= priceIndex) return BUDGET_FITS;
  if (buyerIndex === priceIndex - 1) return BUDGET_ONE_RANGE_BELOW;
  return BUDGET_FAR_BELOW;
}

const FINANCING_POINTS: Record<FinancingValue, number> = {
  YES: FINANCING_YES,
  PARTIAL: FINANCING_PARTIAL,
  NO: FINANCING_NO,
};

const TIMEFRAME_POINTS: Record<TimeframeValue, number> = {
  IMMEDIATE: TIMEFRAME_IMMEDIATE,
  ONE_TO_THREE_MONTHS: TIMEFRAME_ONE_TO_THREE_MONTHS,
  THREE_TO_SIX_MONTHS: TIMEFRAME_THREE_TO_SIX_MONTHS,
  JUST_BROWSING: TIMEFRAME_JUST_BROWSING,
};

export function computeLeadScore(input: LeadScoreInput): { score: number; isBroker: boolean } {
  let score = 0;
  score += budgetPoints(input.budgetRange, input.listingPrice);
  score += input.financing ? FINANCING_POINTS[input.financing] : FINANCING_NOT_ANSWERED;
  score += input.timeframe ? TIMEFRAME_POINTS[input.timeframe] : TIMEFRAME_NOT_ANSWERED;
  if ((input.message ?? "").trim().length >= MESSAGE_MIN_CHARS) score += MESSAGE_BONUS;
  if (input.budgetRange && input.financing && input.timeframe && input.inquirerType) score += ALL_CHIPS_BONUS;

  // Brokers are flagged for the admin, not penalised
  const isBroker = input.inquirerType === "BROKER";
  return { score: Math.min(100, Math.max(0, score)), isBroker };
}
