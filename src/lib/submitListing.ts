import type { StartCheckoutResult } from "@/actions/checkout";

/** Long enough for photos and documents on a slow phone connection */
const TIMEOUT_MS = 5 * 60 * 1000;

const NO_ANSWER =
  "לא קיבלנו אישור שהמודעה נשמרה. כדאי לבדוק ב\"העסקים שלי\" (בלשונית חדשה) אם היא מופיעה שם, ואם לא, לנסות שוב. הפרטים והתמונות עדיין כאן.";

/**
 * Browser only: sends a new listing and starts its payment (app/api/listings/submit). Never throws, so
 * the button can't stay on "שומר...": a dropped connection or an unreadable answer is an error message too.
 */
export async function submitListing(formData: FormData): Promise<StartCheckoutResult> {
  try {
    const response = await fetch("/api/listings/submit", { method: "POST", body: formData, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status === 413) return { success: false, error: "הקבצים כבדים מדי. נסו עם פחות תמונות או מסמכים." };
    const result = (await response.json()) as StartCheckoutResult;
    return typeof result?.success === "boolean" ? result : { success: false, error: NO_ANSWER };
  } catch (error) {
    console.error("Submitting the listing failed", error);
    return { success: false, error: NO_ANSWER };
  }
}
