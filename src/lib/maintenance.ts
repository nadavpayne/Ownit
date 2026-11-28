// Maintenance mode (MAINTENANCE_MODE=1 in the environment): every page, server action and API
// route answers 503 with a short Hebrew page, so nothing reads or writes the database (used while
// the database moves, 28.11–1.12.2026). 503 + Retry-After tells Google the outage is temporary.

/** True while the site is switched off for maintenance. */
export function isMaintenance(): boolean {
  return process.env.MAINTENANCE_MODE === "1";
}

const HTML = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Ownit – האתר בשדרוג</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f8fafc; color: #0f172a;
         font-family: system-ui, -apple-system, "Segoe UI", Arial, sans-serif; text-align: center; }
  main { padding: 32px 20px; max-width: 460px; }
  img { width: 140px; height: auto; }
  h1 { font-size: 28px; margin: 24px 0 12px; }
  p { font-size: 17px; line-height: 1.6; color: #475569; margin: 0 0 10px; }
  a { color: #ea580c; font-weight: 600; }
</style>
</head>
<body>
<main>
  <img src="/brand/logo.png" alt="Ownit">
  <h1>האתר בשדרוג</h1>
  <p>אנחנו מעבירים את Ownit לשרתים חדשים. כל המודעות והחשבונות שמורים.</p>
  <p>נחזור ביום שלישי, 1 בדצמבר, בשעות הבוקר.</p>
  <p>לשאלות: <a href="mailto:help@ownit-il.com">help@ownit-il.com</a></p>
</main>
</body>
</html>`;

/** The 503 maintenance page. */
export function maintenanceResponse(): Response {
  return new Response(HTML, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8", "retry-after": "86400", "cache-control": "no-store" },
  });
}
