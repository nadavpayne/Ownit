import { unstable_cache } from "next/cache";

const GRAPHQL_URL = "https://api.cloudflare.com/client/v4/graphql";

// Unique visitors to ownit-il.com in the last 24 hours, from Cloudflare's zone analytics (the
// "Unique visitors" number on the Cloudflare dashboard). Summed from the last 24 hourly buckets,
// which is how the dashboard's "Previous 24 hours" view counts them.
// Needs two Worker secrets (wrangler secret put):
//   CLOUDFLARE_ANALYTICS_TOKEN: an API token with Zone > Analytics > Read on ownit-il.com
//   CLOUDFLARE_ZONE_ID: the zone id, from the ownit-il.com overview page on the dashboard
// Returns null when they are missing or the API fails, and the home page falls back to WEEKLY_VIEWS.
const QUERY = `query ($zoneTag: string, $since: Time, $until: Time) {
  viewer {
    zones(filter: { zoneTag: $zoneTag }) {
      httpRequests1hGroups(limit: 48, filter: { datetime_geq: $since, datetime_lt: $until }) {
        uniq { uniques }
      }
    }
  }
}`;

type Response = {
  data?: { viewer?: { zones?: { httpRequests1hGroups?: { uniq?: { uniques?: number } }[] }[] } };
  errors?: { message: string }[] | null;
};

async function fetchVisitorsLast24h(): Promise<number | null> {
  const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
  const zoneTag = process.env.CLOUDFLARE_ZONE_ID;
  if (!token || !zoneTag) return null;

  // The current hour's bucket is still filling, so it counts; the window starts 24 hours before it
  const until = new Date();
  const since = new Date(until.getTime() - 24 * 60 * 60 * 1000);
  since.setUTCMinutes(0, 0, 0);

  try {
    const res = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { zoneTag, since: since.toISOString(), until: until.toISOString() } }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as Response;
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
    const groups = json.data?.viewer?.zones?.[0]?.httpRequests1hGroups;
    if (!groups) throw new Error("no zone data");
    const total = groups.reduce((sum, g) => sum + (g.uniq?.uniques ?? 0), 0);
    return total > 0 ? total : null;
  } catch (err) {
    console.error("[cloudflare-visitors]", err);
    return null;
  }
}

/** Unique visitors in the last 24 hours, refreshed every 5 minutes (the home page rebuilds on the same beat). */
export const getVisitorsLast24h = unstable_cache(fetchVisitorsLast24h, ["cf-visitors-24h"], { revalidate: 300 });
