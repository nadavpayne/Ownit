import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { TERMS_OF_USE } from "@/content/legal/terms";

export const metadata: Metadata = {
  title: "תקנון ותנאי שימוש - Ownit",
  description: "התנאים לשימוש באתר Ownit: הרשמה, פרסום מודעות, פניות לבעלי עסקים, מחזור מאומת והגבלת אחריות.",
};

export default function TermsPage() {
  return <LegalDocument content={TERMS_OF_USE} />;
}
