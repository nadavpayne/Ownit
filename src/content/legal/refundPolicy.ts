import { LEGAL_DETAILS as L, REFUND_POLICY_UPDATED } from "@/content/legal/config";
import type { LegalDocumentContent } from "@/content/legal/types";
import { CONTACT } from "@/lib/seo/site";

// NOTE FOR A LAWYER (not shown on the site): this "no cancellation, no refund" wording has not
// been reviewed. Before relying on it, have a lawyer check it against the Consumer Protection Law
// (חוק הגנת הצרכן), especially the right to cancel a distance transaction (עסקת מכר מרחוק, section
// 14ג and the cancellation regulations) and whether a service that has already started may be excluded.

const whatsapp = CONTACT.whatsappNumber ? `[וואטסאפ](https://wa.me/${CONTACT.whatsappNumber})` : "וואטסאפ";

export const REFUND_POLICY: LegalDocumentContent = {
  title: "מדיניות ביטולים והחזרים",
  updated: REFUND_POLICY_UPDATED,
  intro: [
    "**ב-Ownit אין ביטולים ואין החזרים כספיים על חבילות פרסום.** כאן מפורט בדיוק מה זה אומר, כדי שתדעו את זה לפני התשלום.",
  ],
  sections: [
    {
      id: "final",
      title: "התשלום סופי",
      blocks: [
        {
          type: "p",
          text: "התשלום על חבילת פרסום ([בסיסי, מודגש או מכירה מהירה](/pricing)) הוא סופי ואינו מוחזר בשום מקרה.",
        },
      ],
    },
    {
      id: "no-refund-cases",
      title: "אין החזר, מלא או חלקי, גם במקרים האלה",
      blocks: [
        {
          type: "ul",
          items: [
            "העסק נמכר במהלך תקופת הפרסום, דרך Ownit או בכל דרך אחרת.",
            "המפרסם מחליט להסיר את המודעה.",
            "Ownit דוחה את המודעה או מסירה אותה לפי [התקנון](/terms#listings).",
            "המפרסם מבקש לבטל מכל סיבה אחרת.",
          ],
        },
      ],
    },
    {
      id: "until-end",
      title: "המודעה נשארת עד סוף התקופה",
      blocks: [
        {
          type: "p",
          text: "המודעה ממשיכה להיות זמינה באתר עד סוף התקופה ששולמה (120 יום מיום התשלום). אם העסק נמכר, אפשר לסמן אותו \"נמכר\" או להסיר את המודעה בעמוד [העסקים שלי](/my-businesses).",
        },
      ],
    },
    {
      id: "contact",
      title: "שאלות על חיובים",
      blocks: [
        {
          type: "p",
          text: `לכל פנייה בנושא חיובים: [${L.privacyEmail}](mailto:${L.privacyEmail}), טלפון ${L.phone} או ${whatsapp}.`,
        },
      ],
    },
  ],
};
