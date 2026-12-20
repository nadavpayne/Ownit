import { unstable_cache } from "next/cache";

const GRAPHQL_URL = "https://api.cloudflare.com/client/v4/graphql";

// The owner only wants the home page to show a visitor count of 1,000 or more (20.12.2026).
export const MIN_VISITORS_SHOWN = 1000;

// Unique visitors to ownit-il.com from Cloudflare's zone analytics (the "Unique visitors" number on the
// Cloudflare dashboard): the last 24 hours, summed from hourly buckets the way the dashboard's
// "Previous 24 hours" view counts them, plus each of the last 14 full days (UTC).
// Needs two Worker secrets: CLOUDFLARE_ANALYTICS_TOKEN (API token, Zone > Analytics > Read on
// ownit-il.com) and CLOUDFLARE_ZONE_ID. Missing or failing, everything returns null.
const QUERY = `query ($zoneTag: string, $since: Time, $until: Time, $daysFrom: Date, $daysTo: Date) {
  viewer {
    zones(filter: { zoneTag: $zoneTag }) {
      hours: httpRequests1hGroups(limit: 48, filter: { datetime_geq: $since, datetime_lt: $until }) {
        uniq { uniques }
      }
      days: httpRequests1dGroups(limit: 14, filter: { date_geq: $daysFrom, date_lt: $daysTo }) {
        dimensions { date }
        uniq { uniques }
      }
    }
  }
}`;

type Response = {
  data?: {
    viewer?: {
      zones?: {
        hours?: { uniq?: { uniques?: number } }[];
        days?: { dimensions?: { date?: string }; uniq?: { uniques?: number } }[];
      }[];
    };
  };
  errors?: { message: string }[] | null;
};

export type VisitorStats = {
  last24h: number;
  /** Full days (YYYY-MM-DD, UTC), oldest first */
  days: { date: string; visitors: number }[];
};

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

async function fetchVisitorStats(): Promise<VisitorStats | null> {
  const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
  const zoneTag = process.env.CLOUDFLARE_ZONE_ID;
  if (!token || !zoneTag) return null;

  // The current hour's bucket is still filling, so it counts; the window starts 24 hours before it
  const until = new Date();
  const since = new Date(until.getTime() - 24 * 60 * 60 * 1000);
  since.setUTCMinutes(0, 0, 0);
  const daysFrom = new Date(until.getTime() - 14 * 24 * 60 * 60 * 1000);

  try {
    const res = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: QUERY,
        variables: { zoneTag, since: since.toISOString(), until: until.toISOString(), daysFrom: isoDate(daysFrom), daysTo: isoDate(until) },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as Response;
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
    const zone = json.data?.viewer?.zones?.[0];
    if (!zone) throw new Error("no zone data");
    return {
      last24h: (zone.hours ?? []).reduce((sum, g) => sum + (g.uniq?.uniques ?? 0), 0),
      days: (zone.days ?? [])
        .map((d) => ({ date: d.dimensions?.date ?? "", visitors: d.uniq?.uniques ?? 0 }))
        .filter((d) => d.date)
        .sort((a, b) => a.date.localeCompare(b.date)),
    };
  } catch (err) {
    console.error("[cloudflare-visitors]", err);
    return null;
  }
}

/** Refreshed every 5 minutes (the home page rebuilds on the same beat). */
export const getVisitorStats = unstable_cache(fetchVisitorStats, ["cf-visitor-stats"], { revalidate: 300 });

/**
 * What the home page shows: the last 24 hours when that is 1,000 or more. Otherwise one of the recent full days
 * that reached 1,000 (shown as "per day", no date, at the owner's request), taking turns every 5 minutes. Null when no count reaches 1,000.
 */
export type VisitorHighlight = { visitors: number; date: string | null };

export function pickVisitorHighlight(stats: VisitorStats | null, now = Date.now()): VisitorHighlight | null {
  if (!stats) return null;
  if (stats.last24h >= MIN_VISITORS_SHOWN) return { visitors: stats.last24h, date: null };
  const busyDays = stats.days.filter((d) => d.visitors >= MIN_VISITORS_SHOWN);
  if (busyDays.length === 0) return null;
  const day = busyDays[Math.floor(now / (5 * 60 * 1000)) % busyDays.length];
  return { visitors: day.visitors, date: day.date };
}
