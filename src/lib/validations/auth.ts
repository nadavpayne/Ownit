import { z } from "zod";

// bcrypt only uses the first 72 bytes, so longer passwords would be silently cut
const passwordField = z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים").max(72, "הסיסמה ארוכה מדי");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "יש להזין שם מלא").max(100, "השם ארוך מדי"),
  email: z.email("כתובת אימייל לא תקינה").max(200, "כתובת אימייל לא תקינה"),
  phone: z.string().min(9, "מספר טלפון לא תקין").max(20, "מספר טלפון לא תקין"),
  password: passwordField,
  role: z.enum(["BUYER", "SELLER"]),
  acceptTerms: z.literal(true, { error: "ההרשמה מגיל 18 בלבד. יש לאשר את ההצהרה, את התקנון ואת מדיניות הפרטיות" }),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email("כתובת אימייל לא תקינה"),
  password: z.string().min(1, "יש להזין סיסמה"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: passwordField,
});
