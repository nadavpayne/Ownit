import { SHOW_DRAFTS } from "@/lib/drafts";
import { GOODWILL } from "./goodwill";
import { MARKDOWN_GUIDES, type MarkdownGuide } from "./markdownGuides";
import type { Guide as LegalGuide } from "./types";

// Every guide: the markdown guides (content/guides/*.md) plus the one older guide written in code.
// The older "sell without a broker", "how much is it worth" and "before buying" guides were replaced
// by markdown guides and redirect to them (next.config.ts). The older goodwill guide stays until
// business-goodwill.md is reviewed; then it redirects too.

export type Guide = LegalGuide | MarkdownGuide;

const ALL_GUIDES: Guide[] = [...MARKDOWN_GUIDES, GOODWILL];

/** Guides on the /guides list and in the footer: reviewed ones everywhere, drafts only where drafts show (lib/drafts). */
export const GUIDES = ALL_GUIDES.filter((g) => g.reviewed || SHOW_DRAFTS);

/** Reviewed guides only, for the sitemap and llms.txt: a draft never reaches search engines. */
export const PUBLISHED_GUIDES = ALL_GUIDES.filter((g) => g.reviewed);

/**
 * A guide's page. A markdown guide waiting for review still opens at its URL (noindex), so it can be
 * read on the live site and other guides can link to it; an older draft opens only where drafts show.
 */
export function getGuide(slug: string): Guide | undefined {
  return ALL_GUIDES.find((g) => g.slug === slug && (g.reviewed || SHOW_DRAFTS || isMarkdownGuide(g)));
}

/** True for a guide written in markdown. */
export const isMarkdownGuide = (guide: Guide): guide is MarkdownGuide => "html" in guide;

/** The live goodwill guide's path: the markdown one once reviewed, the older one until then. */
export const GOODWILL_GUIDE_PATH = `/guides/${PUBLISHED_GUIDES.some((g) => g.slug === "business-goodwill") ? "business-goodwill" : GOODWILL.slug}`;
