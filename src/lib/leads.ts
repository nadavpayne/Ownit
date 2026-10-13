// Labels and options for buyer inquiries (leads). Shared by the public inquiry
// form, the admin panel and the emails, so the wording lives in one place.

export const BUDGET_OPTIONS = [
  { value: "UP_TO_250K", label: "עד 250 אלף ₪" },
  { value: "FROM_250K_TO_500K", label: "250–500 אלף ₪" },
  { value: "FROM_500K_TO_1M", label: "500 אלף – 1 מיליון ₪" },
  { value: "FROM_1M_TO_3M", label: "1–3 מיליון ₪" },
  { value: "ABOVE_3M", label: "מעל 3 מיליון ₪" },
] as const;

export const TIMEFRAME_OPTIONS = [
  { value: "IMMEDIATE", label: "מיידי (עד חודש)" },
  { value: "ONE_TO_THREE_MONTHS", label: "1–3 חודשים" },
  { value: "THREE_TO_SIX_MONTHS", label: "3–6 חודשים" },
  { value: "JUST_BROWSING", label: "רק בודק" },
] as const;

export const FINANCING_OPTIONS = [
  { value: "YES", label: "כן" },
  { value: "PARTIAL", label: "חלקית" },
  { value: "NO", label: "לא" },
] as const;

export const INQUIRER_TYPE_OPTIONS = [
  { value: "PRIVATE_BUYER", label: "קונה פרטי" },
  { value: "INVESTOR", label: "משקיע" },
  { value: "BROKER", label: "מתווך" },
  { value: "OTHER", label: "אחר" },
] as const;

export type BudgetValue = (typeof BUDGET_OPTIONS)[number]["value"];
export type TimeframeValue = (typeof TIMEFRAME_OPTIONS)[number]["value"];
export type FinancingValue = (typeof FINANCING_OPTIONS)[number]["value"];
export type InquirerTypeValue = (typeof INQUIRER_TYPE_OPTIONS)[number]["value"];

function labels<T extends readonly { value: string; label: string }[]>(options: T) {
  return Object.fromEntries(options.map((o) => [o.value, o.label])) as Record<T[number]["value"], string>;
}

export const BUDGET_LABELS = labels(BUDGET_OPTIONS);
export const TIMEFRAME_LABELS = labels(TIMEFRAME_OPTIONS);
export const FINANCING_LABELS = labels(FINANCING_OPTIONS);
export const INQUIRER_TYPE_LABELS = labels(INQUIRER_TYPE_OPTIONS);

export const LEAD_STATUSES = ["NEW", "IN_REVIEW", "FORWARDED", "IN_TALKS", "CLOSED", "REJECTED", "ON_HOLD"] as const;
export type LeadStatusValue = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatusValue, string> = {
  NEW: "חדשה",
  IN_REVIEW: "בבדיקה",
  FORWARDED: "הועברה למוכר",
  IN_TALKS: "במשא ומתן",
  CLOSED: "נסגרה עסקה",
  REJECTED: "נדחתה",
  ON_HOLD: "בהשהיה",
};

export const LEAD_STATUS_COLORS: Record<LeadStatusValue, string> = {
  NEW: "bg-brand-50 text-brand-700",
  IN_REVIEW: "bg-sky-50 text-sky-700",
  FORWARDED: "bg-emerald-50 text-emerald-700",
  IN_TALKS: "bg-violet-50 text-violet-700",
  CLOSED: "bg-slate-100 text-slate-700",
  REJECTED: "bg-red-50 text-red-700",
  ON_HOLD: "bg-amber-50 text-amber-700",
};

/**
 * Statuses the admin sets from the dropdown. NEW is set only by a submission
 * (and left automatically on first open); FORWARDED only by actually forwarding.
 */
export const MANUAL_STATUSES = ["IN_REVIEW", "IN_TALKS", "CLOSED", "REJECTED", "ON_HOLD"] as const;

/** Badge for leads waiting too long: NEW / IN_REVIEW older than this. */
export const SLA_WAITING_MS = 24 * 60 * 60 * 1000;
/** Badge for forwarded leads with no status change for this long. */
export const SLA_FORWARDED_MS = 3 * 24 * 60 * 60 * 1000;

// Rejection reasons are no longer collected (rejecting is a plain status now);
// kept so older leads that have one still display it.
export const REJECTION_REASON_OPTIONS = [
  { value: "BROKER", label: "מתווך" },
  { value: "IRRELEVANT_BUDGET", label: "תקציב לא רלוונטי" },
  { value: "UNRELIABLE_DETAILS", label: "פרטים לא אמינים" },
  { value: "SPAM", label: "ספאם" },
  { value: "OTHER", label: "אחר" },
] as const;

export type RejectionReasonValue = (typeof REJECTION_REASON_OPTIONS)[number]["value"];
export const REJECTION_REASON_LABELS = labels(REJECTION_REASON_OPTIONS);

/** Score badge colour: green = strong lead, amber = worth a look, slate = weak. */
export function scoreColor(score: number): string {
  if (score >= 70) return "bg-emerald-100 text-emerald-800";
  if (score >= 40) return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}
