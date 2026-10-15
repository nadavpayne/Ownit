// Content model for the legal pages. Text supports two inline marks, rendered by
// components/legal/LegalDocument: **bold** and [label](href). A placeholder like
// [שם הישות] (square brackets with no link after them) is left as plain text.

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  /** The contact card (entity, email, phone) from config.ts */
  | { type: "contact" };

export type LegalSection = {
  /** Anchor id, used by the table of contents */
  id: string;
  title: string;
  blocks: LegalBlock[];
};

export type LegalDocumentContent = {
  title: string;
  updated: string;
  intro: string[];
  sections: LegalSection[];
};
