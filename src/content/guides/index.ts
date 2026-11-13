import { SHOW_DRAFTS } from "@/lib/drafts";
import { MARKDOWN_GUIDES, type MarkdownGuide } from "./markdownGuides";

// Every guide is a markdown file in content/guides. The older guides written in code were replaced
// and redirect to their markdown versions (next.config.ts).

export type Guide = MarkdownGuide;

/** Guides on the /guides list and in the footer: reviewed ones everywhere, drafts only where drafts show (lib/drafts). */
export const GUIDES = MARKDOWN_GUIDES.filter((g) => g.reviewed || SHOW_DRAFTS);

/** Reviewed guides only, for the sitemap and llms.txt: a draft never reaches search engines. */
export const PUBLISHED_GUIDES = MARKDOWN_GUIDES.filter((g) => g.reviewed);

/** A guide's page. One waiting for review (review_required) still opens at its URL, with noindex. */
export function getGuide(slug: string): Guide | undefined {
  return MARKDOWN_GUIDES.find((g) => g.slug === slug);
}
