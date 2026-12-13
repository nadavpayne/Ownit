import { z } from "zod";
import { containsOffensiveText, OFFENSIVE_TEXT_ERROR } from "@/lib/contentFilter";

/** Public listing text: length-capped and run through the offensive-words filter. */
function publicText(min: number, max: number, minMessage: string, maxMessage: string) {
  return z.string().trim().min(min, minMessage).max(max, maxMessage).refine((v) => !containsOffensiveText(v), OFFENSIVE_TEXT_ERROR);
}

const optionalPublicText = (max: number, maxMessage: string) =>
  z.string().trim().max(max, maxMessage).refine((v) => !containsOffensiveText(v), OFFENSIVE_TEXT_ERROR).optional();

/**
 * Normalizes an Israeli phone number to local format, so "050-123 4567",
 * "+972501234567", "+972-50-123-4567" and "0501234567" are all stored as
 * "0501234567": drops spaces, dashes, dots and parentheses, and turns a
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

/** The one category with no revenue yet (software before launch): its listings skip the revenue range. */
export const PRE_REVENUE_CATEGORY_SLUG = "pre-revenue-software";

/** The digital group (online store, app, Instagram page...): its listings have no street address. */
export const DIGITAL_GROUP_SLUG = "digital-software";

export const businessSchema = z
  .object({
    /** The chosen category is PRE_REVENUE_CATEGORY_SLUG; the server sets it from the database, never from the form */
    preRevenue: z.boolean().default(false),
    /** The category is in DIGITAL_GROUP_SLUG; set by the server from the database, never from the form */
    digital: z.boolean().default(false),
    type: z.enum(["SALE", "PARTNERSHIP", "FRANCHISE", "RENT"]),
    categoryId: z.string().min(1, "יש לבחור קטגוריה"),
    title: publicText(3, 120, "יש להזין כותרת לעסק", "הכותרת ארוכה מדי (עד 120 תווים)"),
    cityId: z.string().min(1, "יש לבחור עיר"),
    address: optionalPublicText(200, "הכתובת ארוכה מדי"),
    addressPrivate: z.boolean().default(false),
    reasonForSale: optionalPublicText(1000, "סיבת המכירה ארוכה מדי (עד 1,000 תווים)"),
    // Empty when the seller ticks "לא ניתן לחשוף את המחיר" (priceHidden); the listing then shows "מחיר לפי פנייה"
    price: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().positive("יש להזין מחיר תקין").optional()),
    priceHidden: z.boolean().default(false),
    // "יש ליווי?" — businesses for sale only
    ownerSupport: z.boolean().optional(),
    // "מתיווך או ללא תיווך?" — through a broker (true) or directly by the owner (false)
    viaBroker: z.boolean().optional(),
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
  .refine((data) => data.digital || (data.address?.length ?? 0) >= 3, {
    message: "יש להזין כתובת מדויקת (רחוב ומספר)",
    path: ["address"],
  })
  .refine((data) => data.priceHidden || data.price != null, {
    message: "יש להזין מחיר, או לסמן שלא ניתן לחשוף אותו",
    path: ["price"],
  })
  .refine((data) => data.type !== "PARTNERSHIP" || !!data.partnerType, {
    message: "יש לבחור סוג שותף מבוקש",
    path: ["partnerType"],
  })
  .refine((data) => data.type === "RENT" || data.preRevenue || !!data.revenueRange, {
    message: "יש לבחור טווח מחזור שנתי",
    path: ["revenueRange"],
  });

export type BusinessInput = z.infer<typeof businessSchema>;

export type ListingType = BusinessInput["type"];

export type ListingEditResult =
  | { success: true; data: BusinessInput }
  | { success: false; error: string; fieldErrors: Record<string, string> };

/**
 * Validates the edit form's fields (all strings, as in the form state and the
 * FormData). The browser runs it before saving and the server runs it again on
 * what arrives, so both show the same Hebrew messages, keyed by field name.
 * The listing type can't be edited; it decides which fields apply.
 */
export function parseListingEdit(type: ListingType, fields: Record<string, string | undefined>, preRevenue = false, digital = false): ListingEditResult {
  const raw = (key: string) => fields[key] ?? "";
  const optional = (key: string) => {
    const value = fields[key]?.trim();
    return value ? value : undefined;
  };
  const result = businessSchema.safeParse({
    preRevenue,
    digital,
    type,
    categoryId: raw("categoryId"),
    title: raw("title"),
    cityId: raw("cityId"),
    address: raw("address"),
    addressPrivate: fields.addressPrivate === "true",
    reasonForSale: type === "RENT" ? undefined : optional("reasonForSale"),
    price: raw("price"),
    priceHidden: fields.priceHidden === "true",
    description: raw("description"),
    partnerType: type === "PARTNERSHIP" ? optional("partnerType") : undefined,
    contactName: raw("contactName"),
    contactEmail: raw("contactEmail"),
    contactPhone: raw("contactPhone"),
    useCustomContact: false,
    businessAgeYears: optional("businessAgeYears"),
    employeeCount: optional("employeeCount"),
    revenueRange: optional("revenueRange"),
    annualRevenue: optional("annualRevenue"),
    ownerMonthlyProfit: optional("ownerMonthlyProfit"),
    monthlyRent: optional("monthlyRent"),
    otherMonthlyCosts: optional("otherMonthlyCosts"),
    trend: optional("trend"),
    financialsVisibility: optional("financialsVisibility"),
  });
  if (result.success) return { success: true, data: result.data };

  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { success: false, error: result.error.issues[0]?.message ?? "נתונים לא תקינים", fieldErrors };
}

/** Admin-only part of the edit form ("סטטוס ופרסום"). */
export const adminListingSchema = z.object({
  status: z.enum(["PENDING", "PUBLISHED", "REJECTED", "SOLD"], { error: "סטטוס לא תקין" }),
  isFeatured: z.boolean(),
});

export type AdminListingInput = z.infer<typeof adminListingSchema>;

/** Status names as the admin sees them when changing a listing that already went through approval. */
export const ADMIN_STATUS_OPTIONS = [
  { value: "PUBLISHED", label: "פעיל (מפורסם באתר)" },
  { value: "SOLD", label: "נמכר" },
  { value: "REJECTED", label: "הוסר מהאתר" },
] as const;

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

/** Shown under the description field: the exact address is only revealed after contact. */
export const ADDRESS_PRIVACY_HINT = "אל תכתבו כתובת מדויקת או שם רחוב בתיאור – לכתובת יש שדה משלה, שם אפשר גם להסתיר אותה";

/** The checkbox under the address field (add-business wizard and edit form). */
export const ADDRESS_PRIVATE_LABEL = "להציג את הכתובת רק לצוות Ownit";
