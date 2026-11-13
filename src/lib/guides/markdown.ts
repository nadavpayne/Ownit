import { Marked, type Tokens } from "marked";

// Guide markdown → HTML, plus the FAQ pairs for FAQPage structured data. The files are our own
// content, so their HTML is trusted. Server only (called while rendering). No UI.

/** The site's primary button, for `[CTA: text ← /path]` lines. */
const CTA_CLASS =
  "not-prose inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-brand-700";
const CHECKBOX_CLASS = "task-box me-2 inline-block h-4 w-4 shrink-0 translate-y-0.5 rounded border-2 border-slate-400 bg-white align-baseline";

const escapeAttr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const marked = new Marked({
  gfm: true,
  renderer: {
    /** External links open in a new tab; site links stay in it. */
    link(this: { parser: { parseInline(tokens: Tokens.Generic[]): string } }, token: Tokens.Link) {
      const text = this.parser.parseInline(token.tokens);
      const external = /^https?:\/\//.test(token.href);
      return `<a href="${escapeAttr(token.href)}"${external ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
    },
    /** `- [ ]` items: an empty box, not a form control. */
    checkbox({ checked }: Tokens.Checkbox) {
      return `<span class="${CHECKBOX_CLASS}${checked ? " bg-brand-600" : ""}" aria-hidden="true"></span>`;
    },
  },
});

/** `[CTA: label ← /path]` → a button link, before markdown runs (inline HTML passes through). */
function ctaToHtml(markdown: string): string {
  return markdown.replace(/\[CTA:\s*(.+?)\s*←\s*(\/[^\]\s]*)\s*\]/g, (_, label: string, href: string) => `<a href="${escapeAttr(href)}" class="${CTA_CLASS}">${label}</a>`);
}

/** The guide body as HTML; tables scroll sideways on phones instead of overflowing. */
export function renderGuideMarkdown(markdown: string): string {
  const html = marked.parse(ctaToHtml(markdown), { async: false }) as string;
  return html.replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, "</table></div>");
}

export type FaqPair = { question: string; answer: string };

/** Markdown inline marks reduced to plain text: [label](href) → label, **bold** → bold. */
const plainText = (markdown: string) =>
  markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*(.+?)\*\*|\*(.+?)\*/g, (_, bold, em) => bold ?? em)
    .replace(/\s+/g, " ")
    .trim();

/**
 * The questions under the "## שאלות נפוצות" heading: each `### question` and the text after it,
 * as plain text. The FAQPage JSON-LD is built from these, so it always matches the visible FAQ.
 */
export function extractFaqs(markdown: string): FaqPair[] {
  const section = markdown.split(/^## שאלות נפוצות\s*$/m)[1];
  if (!section) return [];
  const until = section.split(/^## /m)[0];
  return until
    .split(/^### /m)
    .slice(1)
    .map((chunk) => {
      const [question, ...rest] = chunk.split(/\r?\n/);
      return { question: plainText(question), answer: plainText(rest.join(" ")) };
    })
    .filter((pair) => pair.question && pair.answer);
}
