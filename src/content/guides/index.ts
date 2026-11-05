import { SHOW_DRAFTS } from "@/lib/drafts";
import { BEFORE_BUYING } from "./before-buying";
import { BUSINESS_VALUATION } from "./business-valuation";
import { GOODWILL } from "./goodwill";
import { SELL_WITHOUT_BROKER } from "./sell-without-broker";
import type { Guide } from "./types";

const ALL_GUIDES: Guide[] = [SELL_WITHOUT_BROKER, BUSINESS_VALUATION, GOODWILL, BEFORE_BUYING];

/** Guides visible here: reviewed ones everywhere, drafts only where drafts show (lib/drafts). */
export const GUIDES = ALL_GUIDES.filter((g) => g.reviewed || SHOW_DRAFTS);

/** Reviewed guides only, for the sitemap: a draft never reaches search engines. */
export const PUBLISHED_GUIDES = ALL_GUIDES.filter((g) => g.reviewed);

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

export type { Guide };
