import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@/lib/guides/frontmatter";
import { extractFaqs, renderGuideMarkdown, type FaqPair } from "@/lib/guides/markdown";

// The markdown guides in content/guides/*.md (the SEO package of 12.11.2026), read once per
// server process. Server only: it reads files.

export type GuideAudience = "sellers" | "buyers" | "sellers_and_buyers" | "press_and_buyers";

export type MarkdownGuide = {
  kind: "markdown";
  slug: string;
  /** The H1, also the name on the /guides list */
  title: string;
  /** <title>, used as is (it already ends in "| Ownit") */
  metaTitle: string;
  description: string;
  audience: GuideAudience;
  /** false while the file has `review_required`: noindex, out of the sitemap and the /guides list */
  reviewed: boolean;
  html: string;
  /** FAQ pairs for FAQPage JSON-LD, only when the file asks for it (faq_schema: true) */
  faqs: FaqPair[];
  /** ISO date the guide was last edited: its `updated:` frontmatter, else this build date. Shown on the page and used by Article.dateModified and the sitemap */
  modified: string;
};

const BUILD_DATE = new Date().toISOString().slice(0, 10);

const DIR = path.join(process.cwd(), "content", "guides");

/** One file → a guide. Throws on a file with no slug or h1, so a broken guide fails the build. */
function loadGuide(file: string): MarkdownGuide {
  const { data, body } = parseFrontmatter(readFileSync(path.join(DIR, file), "utf8"));
  const slug = String(data.slug ?? "");
  const title = String(data.h1 ?? "");
  if (!slug || !title) throw new Error(`content/guides/${file}: missing slug or h1`);
  return {
    kind: "markdown",
    slug,
    title,
    metaTitle: String(data.title ?? title),
    description: String(data.meta_description ?? ""),
    audience: (data.audience as GuideAudience) ?? "buyers",
    reviewed: !data.review_required,
    html: renderGuideMarkdown(body),
    faqs: data.faq_schema === true ? extractFaqs(body) : [],
    // `updated:` must be YYYY-MM-DD; anything else falls back to the build date
    modified: /^\d{4}-\d{2}-\d{2}$/.test(String(data.updated ?? "")) ? String(data.updated) : BUILD_DATE,
  };
}

export const MARKDOWN_GUIDES: MarkdownGuide[] = readdirSync(DIR)
  .filter((file) => file.endsWith(".md"))
  .sort()
  .map(loadGuide);
