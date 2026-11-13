// Self-checks for the markdown guides: frontmatter, CTA buttons, checklists, external links, FAQ.
//   npx tsx scripts/test-guides.ts

import assert from "node:assert/strict";
import { parseFrontmatter } from "@/lib/guides/frontmatter";
import { extractFaqs, renderGuideMarkdown } from "@/lib/guides/markdown";
import { MARKDOWN_GUIDES } from "@/content/guides/markdownGuides";

const { data, body } = parseFrontmatter('---\nslug: a-b\ntitle: "x | Ownit"\nkeywords: [one, two]\nfaq_schema: true\n---\n\n## Hi\n');
assert.deepEqual(data, { slug: "a-b", title: "x | Ownit", keywords: ["one", "two"], faq_schema: true });
assert.equal(body.trim(), "## Hi");

const html = renderGuideMarkdown("[CTA: למחשבון ← /calculator] · [מדריך](/guides/x)\n\n- [ ] **1. בדיקה**\n\n[מקור](https://example.com)\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n");
assert.match(html, /<a href="\/calculator" class="[^"]*bg-brand-600[^"]*">למחשבון<\/a>/);
assert.match(html, /<a href="\/guides\/x">מדריך<\/a>/);
assert.match(html, /<span class="task-box[^"]*" aria-hidden="true"><\/span>/);
assert.doesNotMatch(html, /<input/);
assert.match(html, /<a href="https:\/\/example.com" target="_blank" rel="noopener">מקור<\/a>/);
assert.match(html, /<div class="table-scroll"><table>/);

assert.deepEqual(extractFaqs("## שאלות נפוצות\n\n### שאלה?\nתשובה עם [קישור](/x).\n\n## אחר\n### לא"), [{ question: "שאלה?", answer: "תשובה עם קישור." }]);

// The real files: 11 guides, the 3 with review_required held back, FAQs where faq_schema is true
assert.equal(MARKDOWN_GUIDES.length, 11);
assert.deepEqual(MARKDOWN_GUIDES.filter((g) => !g.reviewed).map((g) => g.slug).sort(), ["business-goodwill", "business-price-index", "business-sale-agreement"]);
assert.deepEqual(MARKDOWN_GUIDES.filter((g) => g.faqs.length).map((g) => [g.slug, g.faqs.length]).sort(), [["buying-an-existing-business", 3], ["selling-a-business-in-israel", 4], ["small-business-valuation", 4]]);
for (const g of MARKDOWN_GUIDES) assert.doesNotMatch(g.html, /\[CTA:|\[ \]|<h1/, g.slug);
console.log("guides: ok");
