import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export function clientIp(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Salted so the stored value can't be turned back into an IP with a lookup table. */
export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${ip}`).digest("hex");
}

/** Hashed IP of the current request (server actions and route handlers). */
export async function requestIpHash(): Promise<string> {
  return hashIp(clientIp(await headers()));
}

/**
 * Counts one hit for `key` in the current fixed window and returns true once the
 * window has seen more than `limit` hits. Counters live in the database, so the
 * limit holds across serverless instances (an in-memory map would reset per instance).
 */
export async function isRateLimited(key: string, limit: number, windowMs: number): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const hit = () =>
    prisma.rateLimit.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
      select: { count: true },
    });
  try {
    const { count } = await hit().catch(() => hit()); // retry once: two first hits can race on create
    return count > limit;
  } catch (error) {
    // Never lock everyone out because the counter table is unreachable
    console.error("[rate-limit] counter failed", error);
    return false;
  }
}

export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;

/** Deletes counters whose window ended over a day ago. Called from the daily backup cron. */
export async function pruneRateLimits(): Promise<number> {
  const { count } = await prisma.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 25 * HOUR) } } });
  return count;
}
