// Shared by the add-business wizard (client), the create action and the public
// business page, so labels and limits are defined once.

export const REVENUE_RANGE_OPTIONS = [
  { value: "UP_TO_500K", label: "עד 500 אלף" },
  { value: "FROM_500K_TO_1M", label: "500 אלף–1 מיליון" },
  { value: "FROM_1M_TO_2M", label: "1–2 מיליון" },
  { value: "FROM_2M_TO_4M", label: "2–4 מיליון" },
  { value: "ABOVE_4M", label: "מעל 4 מיליון" },
] as const;

export type RevenueRangeValue = (typeof REVENUE_RANGE_OPTIONS)[number]["value"];

/** The revenue-range option an exact annual revenue falls in. */
export function revenueRangeFor(annualRevenue: number): RevenueRangeValue {
  if (annualRevenue <= 500_000) return "UP_TO_500K";
  if (annualRevenue <= 1_000_000) return "FROM_500K_TO_1M";
  if (annualRevenue <= 2_000_000) return "FROM_1M_TO_2M";
  if (annualRevenue <= 4_000_000) return "FROM_2M_TO_4M";
  return "ABOVE_4M";
}

export const REVENUE_RANGE_LABELS = Object.fromEntries(
  REVENUE_RANGE_OPTIONS.map((o) => [o.value, `${o.label} ₪`])
) as Record<RevenueRangeValue, string>;

export const TREND_OPTIONS = [
  { value: "GROWING", label: "צמיחה" },
  { value: "STABLE", label: "יציבות" },
  { value: "DECLINING", label: "ירידה" },
] as const;

export type TrendValue = (typeof TREND_OPTIONS)[number]["value"];

export const TREND_LABELS = Object.fromEntries(TREND_OPTIONS.map((o) => [o.value, o.label])) as Record<
  TrendValue,
  string
>;

export const VISIBILITY_OPTIONS = [
  { value: "EXACT", label: "מספרים מדויקים" },
  { value: "RANGE", label: "טווח בלבד" },
] as const;

export type VisibilityValue = (typeof VISIBILITY_OPTIONS)[number]["value"];

/** Amount columns are Postgres INTEGER (max ~2.1 billion), so 9 digits is the safe cap. */
export const MAX_AMOUNT_DIGITS = 9;

// Turnover-verification uploads
export const MAX_VERIFICATION_FILES = 5;
export const MAX_VERIFICATION_FILE_BYTES = 10 * 1024 * 1024;
export const VERIFICATION_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];

export function verificationExtension(fileName: string): string | null {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return ALLOWED_EXTENSIONS.includes(ext) ? ext : null;
}

/** Client-side pre-check; the server re-checks everything, including the file's real content. */
export function verificationFileError(file: { name: string; size: number }): string | null {
  if (!verificationExtension(file.name)) return `${file.name}: ניתן להעלות רק PDF, JPG או PNG`;
  if (file.size > MAX_VERIFICATION_FILE_BYTES) return `${file.name}: הקובץ גדול מ-10MB`;
  if (file.size === 0) return `${file.name}: הקובץ ריק`;
  return null;
}
