// Links to Ownit's Facebook group. They go through /group?from=<place>, so the Worker logs show
// which place on the site brings people (Facebook doesn't say where a new member came from).

/** Where a link to the group sits: on the site, or in the Instagram bio. */
export const GROUP_LINK_SOURCES = ["inquiry", "listing", "footer", "instagram"] as const;
export type GroupLinkSource = (typeof GROUP_LINK_SOURCES)[number];

export const facebookGroupHref = (source: GroupLinkSource) => `/group?from=${source}`;

/** The place named in the link; anything unknown counts as "other", so logs hold no free text from visitors. */
export function groupLinkSource(from: string | null): GroupLinkSource | "other" {
  return GROUP_LINK_SOURCES.find((s) => s === from) ?? "other";
}
