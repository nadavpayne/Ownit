import { z } from "zod";

export const businessSchema = z
  .object({
    type: z.enum(["SALE", "PARTNERSHIP", "FRANCHISE"]),
    categoryId: z.string().min(1, "יש לבחור קטגוריה"),
    title: z.string().min(3, "יש להזין כותרת לעסק"),
    cityId: z.string().min(1, "יש לבחור עיר"),
    address: z.string().optional(),
    reasonForSale: z.string().optional(),
    price: z.coerce.number().positive("יש להזין מחיר תקין"),
    description: z.string().min(10, "יש להזין תיאור של לפחות 10 תווים"),
    partnerType: z.enum(["INVESTOR", "ACTIVE", "SILENT"]).optional(),

    // Financials — all optional per spec ("לא חובה")
    annualRevenue: z.coerce.number().positive().optional().or(z.literal("")),
    avgMonthlyIncome: z.coerce.number().positive().optional().or(z.literal("")),
    monthlyOperatingCosts: z.coerce.number().positive().optional().or(z.literal("")),
    hasProfitLossReport: z.boolean().optional(),
    businessAgeYears: z.coerce.number().int().nonnegative().optional().or(z.literal("")),
    employeeCount: z.coerce.number().int().nonnegative().optional().or(z.literal("")),
  })
  .refine((data) => data.type !== "PARTNERSHIP" || !!data.partnerType, {
    message: "יש לבחור סוג שותף מבוקש",
    path: ["partnerType"],
  });

export type BusinessInput = z.infer<typeof businessSchema>;

export const BUSINESS_TYPE_LABELS: Record<string, string> = {
  SALE: "עסק למכירה",
  PARTNERSHIP: "שותפות",
  FRANCHISE: "זכיינות",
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
