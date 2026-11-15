import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { REFUND_POLICY } from "@/content/legal/refundPolicy";

export const metadata: Metadata = {
  title: "מדיניות ביטולים והחזרים",
  description: "חבילות הפרסום ב-Ownit: התשלום סופי, אין ביטולים ואין החזרים כספיים. כל הפרטים ודרכי פנייה בנושא חיובים.",
  alternates: { canonical: "/refund-policy" },
};

/** /refund-policy: no cancellations and no refunds on advertising packages. */
export default function RefundPolicyPage() {
  return <LegalDocument content={REFUND_POLICY} />;
}
