import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "יש להזין שם מלא").max(100, "השם ארוך מדי"),
  email: z.email("כתובת אימייל לא תקינה").max(200, "כתובת אימייל לא תקינה"),
  phone: z.string().min(9, "מספר טלפון לא תקין").max(20, "מספר טלפון לא תקין"),
  // bcrypt only uses the first 72 bytes, so longer passwords would be silently cut
  password: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים").max(72, "הסיסמה ארוכה מדי"),
  role: z.enum(["BUYER", "SELLER"]),
  adultConfirmed: z.literal(true, { error: "ההרשמה מותרת מגיל 18 בלבד — יש לאשר את ההצהרה" }),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email("כתובת אימייל לא תקינה"),
  password: z.string().min(1, "יש להזין סיסמה"),
});

export type LoginInput = z.infer<typeof loginSchema>;
