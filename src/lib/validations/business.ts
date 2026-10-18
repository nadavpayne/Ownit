import { z } from "zod";
import { containsOffensiveText, OFFENSIVE_TEXT_ERROR } from "@/lib/contentFilter";

/** Public listing text: length-capped and run through the offensive-words filter. */
function publicText(min: number, max: number, minMessage: string, maxMessage: string) {
  return z.string().trim().min(min, minMessage).max(max, maxMessage).refine((v) => !containsOffensiveText(v), OFFENSIVE_TEXT_ERROR);
}

const optionalPublicText = (max: number, maxMessage: string) =>
  z.string().trim().max(max, maxMessage).refine((v) => !containsOffensiveText(v), OFFENSIVE_TEXT_ERROR).optional();

/**
 * Normalizes an Israeli phone number to local format, so "053-532 2209",
 * "+972535322209", "+972-53-532-2209" and "0535322209" are all stored as
 * "0535322209": drops spaces, dashes, dots and parentheses, and turns a
 * +972 / 00972 / 972 prefix into 0.
 */
export function normalizeIsraeliPhone(value: string): string {
  let digits = value.trim().replace(/[\s\-().]/g, "");
  if (digits.startsWith("+972")) digits = digits.slice(4);
  else if (digits.startsWith("00972")) digits = digits.slice(5);
  else if (digits.startsWith("972") && digits.length >= 11) digits = digits.slice(3);
  else return digits;
  // "+972-050..." is a common mistake: keep a single leading 0
  return digits.startsWith("0") ? digits : `0${digits}`;
}

/** Israeli mobile number: 05X followed by 7 digits (10 digits total). */
export function isValidIsraeliPhone(value: string): boolean {
  return /^05\d{8}$/.test(normalizeIsraeliPhone(value));
}

export function isValidEmail(value: string): boolean {
  return z.email().safeParse(value.trim()).success;
}

export const CONTACT_ERRORS = {
  contactName: "יש להזין שם מלא",
  contactEmail: "כתובת אימייל לא תקינה",
  contactPhone: "מספר טלפון לא תקין (05X ו-10 ספרות, או 972+)",
} as const;

// Amount fields arrive as digit strings (the wizard strips the thousands separators).
// Commas/spaces are tolerated here too, then anything but digits is rejected.
const optionalAmount = z
  .string()
  .transform((s) => s.replace(/[,\s]/g, ""))
  .pipe(z.string().regex(/^\d{1,9}$/, "יש להזין מספר שלם וחיובי"))
  .transform(Number)
  .optional();

const optionalCount = z
  .string()
  .regex(/^\d{1,3}$/, "יש להזין מספר שלם")
  .transform(Number)
  .optional();

export const businessSchema = z
  .object({
    type: z.enum(["SALE", "PARTNERSHIP", "FRANCHISE", "RENT"]),
    categoryId: z.string().min(1, "יש לבחור קטגוריה"),
    title: publicText(3, 120, "יש להזין כותרת לעסק", "הכותרת ארוכה מדי (עד 120 תווים)"),
    cityId: z.string().min(1, "יש לבחור עיר"),
    address: optionalPublicText(200, "הכתובת ארוכה מדי"),
    reasonForSale: optionalPublicText(1000, "סיבת המכירה ארוכה מדי (עד 1,000 תווים)"),
    price: z.coerce.number().positive("יש להזין מחיר תקין"),
    description: publicText(10, 10000, "יש להזין תיאור של לפחות 10 תווים", "התיאור ארוך מדי (עד 10,000 תווים)"),
    partnerType: z.enum(["INVESTOR", "ACTIVE", "SILENT"]).optional(),

    // Private contact details — shown only to the listing owner and admins
    contactName: z.string().trim().min(2, CONTACT_ERRORS.contactName),
    contactEmail: z.string().trim().refine(isValidEmail, CONTACT_ERRORS.contactEmail),
    contactPhone: z
      .string()
      .transform(normalizeIsraeliPhone)
      .refine(isValidIsraeliPhone, CONTACT_ERRORS.contactPhone),
    useCustomContact: z.boolean(),

    // Business details (entered on the title step)
    businessAgeYears: optionalCount,
    employeeCount: optionalCount,

    // Financials step — only the revenue range is required (rentals skip the step)
    revenueRange: z
      .enum(["UP_TO_500K", "FROM_500K_TO_1M", "FROM_1M_TO_2M", "FROM_2M_TO_4M", "ABOVE_4M"], {
        error: "יש לבחור טווח מחזור שנתי",
      })
      .optional(),
    annualRevenue: optionalAmount,
    ownerMonthlyProfit: optionalAmount,
    monthlyRent: optionalAmount,
    otherMonthlyCosts: optionalAmount,
    trend: z.enum(["GROWING", "STABLE", "DECLINING"]).optional(),
    financialsVisibility: z.enum(["EXACT", "RANGE"]).default("RANGE"),
  })
  .refine((data) => data.type !== "PARTNERSHIP" || !!data.partnerType, {
    message: "יש לבחור סוג שותף מבוקש",
    path: ["partnerType"],
  })
  .refine((data) => data.type === "RENT" || !!data.revenueRange, {
    message: "יש לבחור טווח מחזור שנתי",
    path: ["revenueRange"],
  });

export type BusinessInput = z.infer<typeof businessSchema>;

export const BUSINESS_TYPE_LABELS: Record<string, string> = {
  SALE: "עסק למכירה",
  PARTNERSHIP: "שותפות",
  FRANCHISE: "זכיינות",
  RENT: "עסק / שטח להשכרה",
};

export const PARTNER_TYPE_LABELS: Record<string, string> = {
  INVESTOR: "משקיע",
  ACTIVE: "פעיל",
  SILENT: "שקט",
};

export const BUSINESS_STATUS_LABELS: Record<string, string> = {
  PENDING: "ממתין לאישור",
  PUBLISHED: "מפורסם",
  REJECTED: "נדחה",
  SOLD: "נמכר",
};
