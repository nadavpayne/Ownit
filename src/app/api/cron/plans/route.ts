import { NextResponse } from "next/server";
import { sendPlanEmails } from "@/lib/planEmails";

export const maxDuration = 60;

// Daily at 08:00 UTC (morning in Israel): the Worker's cron trigger calls this like /api/cron/backup.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const sent = await sendPlanEmails();
    console.info("[plans] sent", sent);
    return NextResponse.json({ ok: true, ...sent });
  } catch (error) {
    console.error("[plans] failed", error);
    return NextResponse.json({ ok: false, error: "Plan emails failed" }, { status: 500 });
  }
}
