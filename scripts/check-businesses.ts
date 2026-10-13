// Business health check — run by Windows Task Scheduler three times a day
// ("Ownit business check"), or by hand with `npm run check:businesses`.
// Pages are checked against HEALTH_CHECK_BASE_URL (default: the local dev server);
// when the site isn't running, only the data and image files are checked.
import "dotenv/config";
import { runBusinessHealthCheck } from "@/lib/healthCheck";
import { formatDateTime } from "@/lib/format";

const baseUrl = (process.env.HEALTH_CHECK_BASE_URL || "http://localhost:3001").replace(/\/$/, "");

async function main() {
  const run = await runBusinessHealthCheck({ baseUrl, trigger: "schedule" });
  console.log(`[${formatDateTime(run.startedAt)}] נבדקו ${run.businessCount} עסקים ב-${Math.round(run.durationMs / 1000)} שניות`);
  console.log(run.pagesChecked ? `דפי האתר נבדקו (${baseUrl})` : `האתר לא היה זמין (${baseUrl}) — נבדקו רק הנתונים והתמונות`);
  console.log(`שגיאות: ${run.errorCount}, אזהרות: ${run.warningCount}`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error("health check failed", err);
    process.exit(1);
  }
);
