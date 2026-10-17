// Records the business-value calculator as a 1080×1920 Instagram Reel by driving
// the real page with Playwright: real typing, taps and scrolling, with a drawn
// finger-tap cursor. Sharp output: CDP screencast frames at a high device scale,
// stitched by ffmpeg into constant 30fps H.264.
//
//   npm run record:calculator
//
// Needs (in .env): OWNIT_TEST_EMAIL, OWNIT_TEST_PASSWORD, FFMPEG_PATH (or ffmpeg on PATH).
// Optional: RECORD_BASE_URL (default http://localhost:3001; a dev server is started
// on that port if nothing answers there).
// Writes to out/calculator-reel/: calculator-reel.mp4, calculator-reel-captions.mp4,
// and stills/ (one frame per scene).
// Nothing is submitted: the calculator only computes in the browser, and the final
// "פרסום העסק למכירה" button is only tap-highlighted, never clicked.
// The longer, start-to-finish version on the live site is record-full.mjs.

import fs from "node:fs";
import path from "node:path";
import { Recorder, VIEWPORT, ensureServer, fingerHelpers, launchPhone, logIn, wait } from "./lib.mjs";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out", "calculator-reel");
let BASE = (process.env.RECORD_BASE_URL || "http://localhost:3001").replace(/\/$/, "");
const EMAIL = process.env.OWNIT_TEST_EMAIL;
const PASSWORD = process.env.OWNIT_TEST_PASSWORD;
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";

const VALUES = {
  group: "קיוסק ומינימרקט",
  region: "מרכז",
  city: "תל אביב-יפו",
  revenue: "1200000",
  profit: "13000",
  chips: ["2–5 שנים", "צמיחה", "מתנהל גם בלעדיי", "דוחות מסודרים מרו״ח"],
};

const CAPTIONS = {
  hook: "כמה שווה העסק שלך?",
  s1: "מחשבון שווי עסק — חינם",
  s2: "בחרו תחום ועיר, הזינו מחזור ורווח",
  s3: "ענו על 4 שאלות קצרות",
  s4: "קבלו טווח שווי",
  s5: "ואת כל החישוב",
};

const SHORT = 400; // pause after each input
const LONG = 1000; // the two allowed long pauses

if (!EMAIL || !PASSWORD) {
  console.error("Set OWNIT_TEST_EMAIL and OWNIT_TEST_PASSWORD in .env");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// One full take

async function take({ captions }) {
  const label = captions ? "captions" : "clean";
  const frameDir = path.join(OUT, `frames-${label}`);
  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.mkdirSync(frameDir, { recursive: true });
  const stillsDir = path.join(OUT, "stills");
  if (!captions) {
    fs.rmSync(stillsDir, { recursive: true, force: true });
    fs.mkdirSync(stillsDir, { recursive: true });
  }

  const { browser, context, page } = await launchPhone();

  // Log in before anything is recorded
  await logIn(page, BASE, EMAIL, PASSWORD);

  const cdp = await context.newCDPSession(page);
  const rec = new Recorder(cdp, frameDir);
  // Scene start times; on-camera length per scene is worked out from the recorded segments
  const marks = [];
  const scene = async (name) => {
    marks.push({ name, t: Date.now() });
    if (captions) await page.evaluate((t) => window.__rec.caption(t), CAPTIONS[name] ?? "");
  };
  // Stills are taken off camera: a screenshot freezes the page for a moment
  const still = async (name) => {
    if (captions) return;
    const rolling = rec.rolling;
    if (rolling) rec.cut();
    await page.screenshot({ path: path.join(stillsDir, `${name}.png`) });
    if (rolling) rec.roll();
  };

  const { headerH, centerOf, fakeTap, tap, type, pickFromSheet } = await fingerHelpers(page);

  // =========================================================================
  // HOOK: reach the real end state off camera, then film 1.5s of the result card
  await page.goto(`${BASE}/calculator`, { waitUntil: "networkidle" });
  await page.locator("#groupId").selectOption({ label: VALUES.group });
  await page.locator("#city").click();
  await page.locator(`#${await page.locator("#city").getAttribute("aria-controls")} button`, { hasText: VALUES.region }).click();
  await page.locator(`#${await page.locator("#city").getAttribute("aria-controls")} button`, { hasText: VALUES.city }).click();
  await page.locator("#annualRevenue").fill(VALUES.revenue);
  await page.locator("#monthlyProfit").fill(VALUES.profit);
  await page.getByRole("button", { name: /רוצים הערכה מדויקת יותר/ }).click();
  for (const chip of VALUES.chips) await page.locator("button[aria-pressed]", { hasText: chip }).click();
  const result = page.locator("#valuation-result");
  await page.evaluate(([h]) => {
    const el = document.getElementById("valuation-result");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - h - 12);
  }, [headerH]);
  await wait(600);
  const hookRange = (await result.innerText()).replace(/\s+/g, " ");

  await rec.begin();
  await wait(300);
  rec.roll();
  await scene("hook");
  await wait(1500);
  await still("0-hook");
  rec.cut();

  // =========================================================================
  // SCENE 1 (screenshot 1): home page promo card → tap "לקבלת הערכת שווי"
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const promoButton = page.getByRole("button", { name: "לקבלת הערכת שווי" });
  await page.evaluate(([h]) => {
    const btn = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("לקבלת הערכת שווי"));
    const card = btn.closest("section");
    const r = card.getBoundingClientRect();
    window.scrollTo(0, r.top + window.scrollY - h - 8);
  }, [headerH]);
  await wait(500);
  await page.evaluate(([x, y]) => window.__rec.place(x, y), [VIEWPORT.width * 0.7, VIEWPORT.height * 0.82]);
  rec.roll();
  await scene("s1");
  await wait(1400); // let the promo card register before the tap
  await page.evaluate(() => window.__rec.show());
  await still("1-promo");
  await tap(promoButton, { bottomReserve: 20 });
  await wait(200);
  rec.cut(); // cut the page load
  await page.waitForURL("**/calculator");
  await page.waitForLoadState("networkidle");
  await page.locator("#groupId").waitFor();
  await wait(400);

  // =========================================================================
  // SCENE 2 (screenshot 2): field, city, revenue, profit
  await page.evaluate(([h]) => {
    const el = document.getElementById("groupId").closest("section");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - h - 10);
  }, [headerH]);
  await wait(300);
  const groupSel = page.locator("#groupId");
  const { x: gx, y: gy } = await centerOf(groupSel);
  await page.evaluate(([x, y]) => window.__rec.place(x, y), [gx, gy + 60]);
  rec.roll();
  await scene("s2");
  await wait(100);
  await pickFromSheet(groupSel, "תחום העסק", VALUES.group);
  await wait(SHORT);

  const cityBtn = page.locator("#city");
  const panel = page.locator(`#${await cityBtn.getAttribute("aria-controls")}`);
  await tap(cityBtn);
  await wait(200);
  await tap(panel.locator("button", { hasText: VALUES.region }), { bottomReserve: 20 });
  await wait(180);
  const cityOption = panel.locator("button", { hasText: VALUES.city });
  await cityOption.evaluate((el) => el.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  await wait(320);
  await tap(cityOption, { bottomReserve: 20 });
  await wait(SHORT);

  await tap(page.locator("#annualRevenue"));
  await type(VALUES.revenue);
  await wait(SHORT);
  await tap(page.locator("#monthlyProfit"));
  await type(VALUES.profit);
  await page.evaluate(() => document.activeElement?.blur());
  await wait(SHORT);
  const bar = page.locator('a[href="#valuation-result"]');
  const firstRange = (await bar.innerText().catch(() => "")).replace(/\s+/g, " ");
  await still("2-details");

  // =========================================================================
  // SCENE 3 (screenshot 3): open "רוצים הערכה מדויקת יותר?" and answer 4 chips
  await scene("s3");
  const moreBtn = page.getByRole("button", { name: /רוצים הערכה מדויקת יותר/ });
  // Bring the section to the top in one scroll, so the chips have room
  await page.evaluate(([to, d]) => window.__rec.smoothScrollTo(to, d), [
    (await page.evaluate(() => window.scrollY)) + ((await moreBtn.boundingBox()).y - headerH - 16),
    420,
  ]);
  await tap(moreBtn);
  await wait(250);
  for (const chip of VALUES.chips) {
    await tap(page.locator("button[aria-pressed]", { hasText: chip }), { bottomReserve: 120, ms: 260 });
    await wait(120);
  }
  await page.evaluate(([x, y]) => window.__rec.move(x, y, 300), [VIEWPORT.width / 2, VIEWPORT.height - 150]);
  await wait(LONG); // the estimate jumps
  const secondRange = (await bar.innerText().catch(() => "")).replace(/\s+/g, " ");
  await still("3-more-precise");

  // =========================================================================
  // SCENE 4 (screenshot 4): tap "לפירוט ←" → the result card
  await scene("s4");
  await fakeTap(bar.locator("text=לפירוט"), { bottomReserve: 0 });
  await page.evaluate(() => window.__rec.hide());
  const cardTop = await page.evaluate(([h]) => {
    const el = document.getElementById("valuation-result");
    return el.getBoundingClientRect().top + window.scrollY - h - 12;
  }, [headerH]);
  await page.evaluate(([to]) => window.__rec.smoothScrollTo(to, 600), [cardTop]);
  await wait(LONG); // the final result card
  await still("4-result");

  // =========================================================================
  // SCENE 5 (screenshot 5): open "איך חישבנו?", scroll once, tap-highlight the CTA
  await scene("s5");
  const summary = result.locator("summary", { hasText: "איך חישבנו?" });
  await tap(summary, { bottomReserve: 40 });
  await wait(200);
  const cta = result.getByRole("button", { name: "פרסום העסק למכירה" });
  const ctaBox = await cta.boundingBox();
  const y0 = await page.evaluate(() => window.scrollY);
  await page.evaluate(([to]) => window.__rec.smoothScrollTo(to, 1500), [y0 + ctaBox.y + ctaBox.height - VIEWPORT.height + 60]);
  await wait(150);
  await still("5-breakdown");
  await fakeTap(cta, { bottomReserve: 20 });
  await wait(1000);
  rec.cut();

  const timings = rec.timings(marks);
  await rec.end();

  const file = path.join(OUT, captions ? "calculator-reel-captions.mp4" : "calculator-reel.mp4");
  const total = rec.encode(FFMPEG, path.join(OUT, `frames-${label}.txt`), file);
  fs.rmSync(frameDir, { recursive: true, force: true });

  await browser.close();
  return { file, total, timings, ranges: { hook: hookRange, afterBasics: firstRange, afterQuestions: secondRange } };
}

// ---------------------------------------------------------------------------

fs.mkdirSync(OUT, { recursive: true });
const server = await ensureServer(ROOT, BASE);
BASE = server.base;
try {
  for (const captions of [false, true]) {
    // One retry: a dev server recompiling mid-take can time out a step
    const r = await take({ captions }).catch((error) => {
      console.warn(`Take failed (${error.name}: ${error.message.split("\n")[0]}), retrying once…`);
      return take({ captions });
    });
    console.log(`\n${path.relative(ROOT, r.file)} — ${r.total.toFixed(1)}s`);
    for (const [k, v] of Object.entries(r.timings)) console.log(`  ${k.padEnd(5)} ${v.toFixed(1)}s`);
    if (!captions) console.log("  values:", JSON.stringify(r.ranges, null, 0));
    if (r.total < 20 || r.total > 25) console.warn(`  ⚠ length ${r.total.toFixed(1)}s is outside 20–25s`);
  }
  console.log(`\nStills: ${path.relative(ROOT, path.join(OUT, "stills"))}`);
} finally {
  server.child?.kill();
}
