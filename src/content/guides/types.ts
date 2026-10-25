import type { LegalDocumentContent } from "@/content/legal/types";

// A guide reuses the legal pages' content model and layout (components/legal/LegalDocument):
// title, "עודכן לאחרונה", intro, numbered sections; text supports **bold** and [label](/path).

export type Guide = LegalDocumentContent & {
  /** URL: /guides/{slug} */
  slug: string;
  /** Meta description and the line on the /guides index */
  description: string;
  /** ISO dates, for the Article structured data */
  published: string;
  modified: string;
  /**
   * false = a draft waiting for the owner's review: shown only where drafts are (lib/drafts),
   * with a banner, and left out of the sitemap. Set to true once reviewed.
   */
  reviewed: boolean;
};
