import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { PRIVACY_POLICY } from "@/content/legal/privacy";

export const metadata: Metadata = {
  title: "מדיניות פרטיות - Ownit",
  description: "איזה מידע Ownit אוספת, למה, עם מי הוא משותף, כמה זמן הוא נשמר ואיך מממשים את הזכויות שלכם.",
};

export default function PrivacyPage() {
  return <LegalDocument content={PRIVACY_POLICY} />;
}
