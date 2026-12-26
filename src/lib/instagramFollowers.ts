import { unstable_cache } from "next/cache";

// Follower count of Ownit's Instagram account (@ownit.il) from Meta's Graph API.
// Needs the Worker secret META_INSTAGRAM_TOKEN: a system user's access token (it doesn't expire) with
// instagram_basic and pages_read_engagement, on the Page and the Instagram account.
const INSTAGRAM_ACCOUNT_ID = "17841471036814594";

// Throws on failure, so a bad answer is never cached and the last good count stays
const fetchFollowers = unstable_cache(
  async (): Promise<number> => {
    const res = await fetch(`https://graph.facebook.com/v26.0/${INSTAGRAM_ACCOUNT_ID}?fields=followers_count`, {
      headers: { Authorization: `Bearer ${process.env.META_INSTAGRAM_TOKEN}` },
      signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json().catch(() => null)) as { followers_count?: number; error?: { message?: string } } | null;
    if (!res.ok || typeof json?.followers_count !== "number") throw new Error(json?.error?.message ?? `HTTP ${res.status}`);
    return json.followers_count;
  },
  ["instagram-followers"],
  { revalidate: 300 }
);

/** The current follower count, refreshed every 5 minutes. Null when it isn't set up or can't be read: show no number then. */
export async function getInstagramFollowers(): Promise<number | null> {
  if (!process.env.META_INSTAGRAM_TOKEN) return null;
  try {
    return await fetchFollowers();
  } catch (error) {
    console.error("[instagram-followers]", error);
    return null;
  }
}
