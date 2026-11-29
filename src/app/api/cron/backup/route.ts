import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createDatabaseBackup } from "@/lib/backup";
import { pruneRateLimits } from "@/lib/rateLimit";

export const maxDuration = 60;

// Daily at 01:00 UTC: the Worker's cron trigger (wrangler.jsonc, worker.ts) calls this with
// "Authorization: Bearer <CRON_SECRET>", so nobody else can trigger a backup.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const backup = await createDatabaseBackup();
    // Housekeeping while we're here
    const [rateLimitRows, expiredTokens] = await Promise.all([
      pruneRateLimits(),
      prisma.emailVerificationToken.deleteMany({ where: { expiresAt: { lt: new Date() } } }).then((r) => r.count),
    ]);
    console.info(`[backup] saved ${backup.key} (${backup.bytes} bytes)`, backup.rows);
    return NextResponse.json({ ok: true, ...backup, pruned: { rateLimitRows, expiredTokens } });
  } catch (error) {
    console.error("[backup] failed", error);
    return NextResponse.json({ ok: false, error: "Backup failed" }, { status: 500 });
  }
}
