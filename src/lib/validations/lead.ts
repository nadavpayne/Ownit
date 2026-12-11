import { z } from "zod";
import { isValidEmail, normalizeIsraeliPhone } from "@/lib/validations/business";

/** Same normalization as the listing contact phone (+972 → 0, separators dropped). */
export const normalizeIsraeliPhoneAny = normalizeIsraeliPhone;

/** Mobile (05X), landline (02/03/04/08/09) or VoIP/landline-style 07X numbers. */
export function isValidIsraeliPhoneAny(value: string): boolean {
  const phone = normalizeIsraeliPhoneAny(value);
  return /^05\d{8}$/.test(phone) || /^07\d{8}$/.test(phone) || /^0[23489]\d{7}$/.test(phone);
}

export const LEAD_ERRORS = {
  fullName: "יש להזין שם מלא",
  phone: "מספר טלפון לא תקין",
  email: "כתובת אימייל לא תקינה",
  message: "ההודעה ארוכה מדי",
  shareConsent: "יש לאשר שמלאו לך 18 ושהפרטים יועברו לבעל העסק",
} as const;

const optionalEnum = <const T extends readonly [string, ...string[]]>(values: T) =>
  z
    .enum(values)
    .optional()
    .or(z.literal("").transform(() => undefined));

export const leadSchema = z.object({
  fullName: z.string().trim().min(2, LEAD_ERRORS.fullName).max(100, LEAD_ERRORS.fullName),
  phone: z.string().trim().max(30, LEAD_ERRORS.phone).refine(isValidIsraeliPhoneAny, LEAD_ERRORS.phone).transform(normalizeIsraeliPhoneAny),
  email: z.string().trim().max(200, LEAD_ERRORS.email).refine(isValidEmail, LEAD_ERRORS.email).transform((s) => s.toLowerCase()),
  budgetRange: optionalEnum(["UP_TO_250K", "FROM_250K_TO_500K", "FROM_500K_TO_1M", "FROM_1M_TO_3M", "ABOVE_3M"]),
  timeframe: optionalEnum(["IMMEDIATE", "ONE_TO_THREE_MONTHS", "THREE_TO_SIX_MONTHS", "JUST_BROWSING"]),
  financing: optionalEnum(["YES", "PARTIAL", "NO"]),
  inquirerType: optionalEnum(["PRIVATE_BUYER", "INVESTOR", "BROKER", "OTHER"]),
  message: z
    .string()
    .trim()
    .max(2000, LEAD_ERRORS.message)
    .optional()
    .transform((s) => (s ? s : undefined)),
  newsletterOptIn: z.boolean(),
  shareConsent: z.boolean().refine((v) => v, LEAD_ERRORS.shareConsent),
});

export type LeadInput = z.infer<typeof leadSchema>;
