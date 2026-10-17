// Records the whole calculator journey on the live site as a ~27s 1080×1920 Reel:
// home page → promo card → every calculator question (live estimate bar) → result,
// "איך חישבנו?" and tips → "פרסום העסק למכירה" opens the listing page → end card.
//
//   npm run record:calculator-full
//
// Needs (in .env): OWNIT_TEST_EMAIL, OWNIT_TEST_PASSWORD, FFMPEG_PATH (or ffmpeg on PATH).
// Optional: RECORD_BASE_URL (default https://ownit-il.com; a localhost URL works too,
// and starts a dev server if nothing answers there).
// Writes to out/calculator-reel-full/: calculator-reel-full.mp4,
// calculator-reel-full-captions.mp4 and stills/ (one frame per scene).
// Nothing is submitted: the calculator only computes in the browser, and the listing
// page is only opened, never filled in.

import fs from "node:fs";
import path from "node:path";
import { Recorder, VIEWPORT, ensureServer, fingerHelpers, launchPhone, logIn, wait } from "./lib.mjs";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out", "calculator-reel-full");
let BASE = (process.env.RECORD_BASE_URL || "https://ownit-il.com").replace(/\/$/, "");
const IS_LOCAL = /\/\/(localhost|127\.0\.0\.1)/.test(BASE);
const EMAIL = process.env.OWNIT_TEST_EMAIL;
const PASSWORD = process.env.OWNIT_TEST_PASSWORD;
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";

// A café/restaurant in Haifa that's doing well
const VALUES = {
  group: "מסעדנות",
  region: "צפון",
  city: "חיפה",
  revenue: "2400000",
  profit: "28000",
  chips: ["5–10 שנים", "צמיחה", "מעורבות חלקית", "דוחות מסודרים מרו״ח"],
  inventory: "40000",
};

const CAPTIONS = {
  home: "כמה שווה העסק שלך?",
  promo: "מחשבון שווי עסק — חינם",
  basics: "תחום, עיר, מחזור ורווח",
  live: "ההערכה מתעדכנת בזמן אמת",
  precise: "עוד 5 שאלות — יותר דיוק",
  result: "טווח שווי גבוה ונמוך",
  breakdown: "כולל איך חישבנו",
  publish: "ומשם — פרסום העסק למכירה",
  end: "",
};

const END_CARD = {
  headline: "כמה שווה העסק שלך?",
  sub: "מחשבון שווי עסק חינמי — תוך דקה",
  url: "ownit-il.com",
};

const SHORT = 380; // pause after each input

if (!EMAIL || !PASSWORD) {
  console.error("Set OWNIT_TEST_EMAIL and OWNIT_TEST_PASSWORD in .env");
  process.exit(1);
}

const clean = (s) => s.replace(/\s+/g, " ").trim();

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

  // The live site's bot check turns away the old headless shell, not Chrome's new headless mode
  const { browser, context, page } = await launchPhone({ channel: IS_LOCAL ? undefined : "chromium" });
  await logIn(page, BASE, EMAIL, PASSWORD);

  const cdp = await context.newCDPSession(page);
  const rec = new Recorder(cdp, frameDir);
  const marks = [];
  const caption = async (text) => {
    if (captions) await page.evaluate((t) => window.__rec.caption(t), text);
  };
  const scene = async (name, { showCaption = true } = {}) => {
    marks.push({ name, t: Date.now() });
    await caption(showCaption ? CAPTIONS[name] ?? "" : "");
  };
  // Stills are taken off camera: a screenshot freezes the page for a moment
  let stillNo = 0;
  const still = async (name) => {
    if (captions) return;
    const rolling = rec.rolling;
    if (rolling) rec.cut();
    await page.screenshot({ path: path.join(stillsDir, `${stillNo++}-${name}.png`) });
    if (rolling) rec.roll();
  };

  const f = await fingerHelpers(page);
  const { headerH, tap, fakeTap, type, scrollTo, scrollY, place, moveTo, pickFromSheet } = f;
  const bar = page.locator('a[href="#valuation-result"]');
  const result = page.locator("#valuation-result");

  // =========================================================================
  // HOME: the top of the home page, then a quick scroll down to the calculator card
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await wait(500);
  const promoTop = await page.evaluate(([h]) => {
    const btn = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("לקבלת הערכת שווי"));
    return btn.closest("section").getBoundingClientRect().top + window.scrollY - h - 8;
  }, [headerH]);

  await rec.begin();
  await wait(300);
  rec.roll();
  await scene("home");
  await wait(1100);
  await still("home");
  await scrollTo(promoTop, 2000);

  // =========================================================================
  // PROMO: tap "לקבלת הערכת שווי"
  await scene("promo");
  await place(VIEWPORT.width * 0.7, VIEWPORT.height * 0.85);
  await page.evaluate(() => window.__rec.show());
  await wait(700);
  await still("promo");
  await tap(page.getByRole("button", { name: "לקבלת הערכת שווי" }), { bottomReserve: 20 });
  await wait(220);
  rec.cut(); // cut the page load
  await page.waitForURL("**/calculator");
  await page.waitForLoadState("networkidle");
  await page.locator("#groupId").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(500);

  // =========================================================================
  // BASICS: field (phone-style picker), city, revenue, profit
  const groupSel = page.locator("#groupId");
  const g = await f.centerOf(groupSel);
  await place(g.x, g.y + 70);
  await page.evaluate(() => window.__rec.show());
  rec.roll();
  // The caption waits until the page title "כמה שווה העסק שלך?" (under it) has registered
  await scene("basics", { showCaption: false });
  await wait(700);
  await caption(CAPTIONS.basics);
  await pickFromSheet(groupSel, "תחום העסק", VALUES.group);
  await wait(SHORT);

  const cityBtn = page.locator("#city");
  const panel = page.locator(`#${await cityBtn.getAttribute("aria-controls")}`);
  await tap(cityBtn);
  await wait(220);
  await tap(panel.locator("button", { hasText: VALUES.region }), { bottomReserve: 20 });
  await wait(180);
  const cityOption = panel.locator("button", { hasText: VALUES.city });
  await cityOption.evaluate((el) => el.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  await wait(320);
  await tap(cityOption, { bottomReserve: 20 });
  await wait(SHORT);
  await still("basics");

  await tap(page.locator("#annualRevenue"));
  await type(VALUES.revenue);
  // The floating estimate bar has just appeared
  await scene("live");
  await wait(SHORT);
  await tap(page.locator("#monthlyProfit"));
  await type(VALUES.profit);
  await page.evaluate(() => document.activeElement?.blur());
  await moveTo(VIEWPORT.width / 2, VIEWPORT.height - 160, 260);
  await wait(700); // watch the bar settle on the new range
  const afterBasics = clean(await bar.innerText().catch(() => ""));
  await still("live");

  // =========================================================================
  // PRECISE: the 4 profile questions and the stock value
  await scene("precise");
  const moreBtn = page.getByRole("button", { name: /רוצים הערכה מדויקת יותר/ });
  await scrollTo((await scrollY()) + ((await moreBtn.boundingBox()).y - headerH - 16), 420);
  await tap(moreBtn);
  await wait(250);
  for (const chip of VALUES.chips) {
    await tap(page.locator("button[aria-pressed]", { hasText: chip }), { bottomReserve: 120, ms: 260 });
    await wait(130);
  }
  await tap(page.locator("#inventory"), { bottomReserve: 130, ms: 300 });
  await type(VALUES.inventory);
  await page.evaluate(() => document.activeElement?.blur());
  await moveTo(VIEWPORT.width / 2, VIEWPORT.height - 160, 260);
  await wait(800); // the estimate jumps
  const afterQuestions = clean(await bar.innerText().catch(() => ""));
  await still("precise");

  // =========================================================================
  // RESULT: "לפירוט ←" → the result card
  await scene("result");
  await fakeTap(bar.locator("text=לפירוט"), { bottomReserve: 0 });
  await page.evaluate(() => window.__rec.hide());
  const cardTop = await page.evaluate(([h]) => {
    const el = document.getElementById("valuation-result");
    return el.getBoundingClientRect().top + window.scrollY - h - 12;
  }, [headerH]);
  await scrollTo(cardTop, 650);
  await wait(1300); // the final range
  const finalResult = clean(await result.innerText());
  await still("result");

  // =========================================================================
  // BREAKDOWN: open "איך חישבנו?", scroll through the adjustments and tips
  await scene("breakdown");
  await tap(result.locator("summary", { hasText: "איך חישבנו?" }), { bottomReserve: 40 });
  await wait(300);
  const cta = result.getByRole("button", { name: "פרסום העסק למכירה" });
  const ctaBox = await cta.boundingBox();
  await scrollTo((await scrollY()) + ctaBox.y + ctaBox.height - VIEWPORT.height + 70, 2300);
  await wait(250);
  await still("breakdown");

  // =========================================================================
  // PUBLISH: the button really opens the listing page (only opened, nothing filled in)
  await scene("publish");
  await tap(cta, { bottomReserve: 20 });
  await wait(220);
  rec.cut();
  await page.waitForURL("**/add-business");
  await page.waitForLoadState("networkidle");
  // Client-side navigation keeps the overlay, finger included
  await page.evaluate(() => { window.__rec.hide(); window.scrollTo(0, 0); });
  // Preload the logo for the end card while off camera
  await page.evaluate(
    (src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = src; }),
    `${BASE}/brand/logo.png`,
  );
  await wait(400);
  rec.roll();
  await caption(CAPTIONS.publish);
  marks.push({ name: "publish2", t: Date.now() });
  await wait(900);
  await still("publish");
  await scrollTo(220, 900);
  await wait(300);

  // =========================================================================
  // END: logo, one line and the address
  await scene("end");
  await page.evaluate((card) => window.__rec.endCard(card), { ...END_CARD, logo: `${BASE}/brand/logo.png` });
  await wait(1100);
  await still("end");
  await wait(1300);
  rec.cut();

  const timings = rec.timings(marks);
  timings.publish = (timings.publish ?? 0) + (timings.publish2 ?? 0);
  delete timings.publish2;
  await rec.end();

  const file = path.join(OUT, captions ? "calculator-reel-full-captions.mp4" : "calculator-reel-full.mp4");
  const total = rec.encode(FFMPEG, path.join(OUT, `frames-${label}.txt`), file);
  fs.rmSync(frameDir, { recursive: true, force: true });

  // Closing new-headless Chrome can hang; the video is already written by now
  await Promise.race([browser.close().catch(() => {}), wait(15_000)]);
  return { file, total, timings, values: { afterBasics, afterQuestions, finalResult: finalResult.slice(0, 120) } };
}

// ---------------------------------------------------------------------------

// The live site's speed varies, and with it a take's length: re-take (up to 3 tries)
// until it lands inside 25–30s
const inRange = (s) => s >= 25 && s <= 30;
async function takeInRange(opts) {
  let best = null;
  const off = (r) => Math.max(25 - r.total, r.total - 30);
  for (let attempt = 1; attempt <= 3; attempt++) {
    // A failed step (slow page load, recompiling dev server) just counts as a try
    const r = await take(opts).catch((error) => {
      console.warn(`Take failed (${error.name}: ${error.message.split("\n")[0]})`);
      return null;
    });
    if (!r) continue;
    if (inRange(r.total)) {
      fs.rmSync(`${r.file}.best`, { force: true });
      return r;
    }
    console.warn(`Take was ${r.total.toFixed(1)}s, outside 25–30s${attempt < 3 ? ", re-taking…" : ""}`);
    if (!best || off(r) < off(best)) {
      // Keep the closest one's video aside, since the next try overwrites the file
      fs.copyFileSync(r.file, `${r.file}.best`);
      best = r;
    }
  }
  if (!best) throw new Error("Every take failed");
  fs.renameSync(`${best.file}.best`, best.file);
  return best;
}

fs.mkdirSync(OUT, { recursive: true });
const server = IS_LOCAL ? await ensureServer(ROOT, BASE) : { base: BASE, child: null };
BASE = server.base;
console.log(`Recording ${BASE}`);
try {
  for (const captions of [false, true]) {
    const r = await takeInRange({ captions });
    console.log(`\n${path.relative(ROOT, r.file)} — ${r.total.toFixed(1)}s`);
    for (const [k, v] of Object.entries(r.timings)) console.log(`  ${k.padEnd(9)} ${v.toFixed(1)}s`);
    if (!captions) console.log("  values:", JSON.stringify(r.values, null, 0));
    if (!inRange(r.total)) console.warn(`  ⚠ length ${r.total.toFixed(1)}s is outside 25–30s`);
  }
  console.log(`\nStills: ${path.relative(ROOT, path.join(OUT, "stills"))}`);
} finally {
  server.child?.kill();
}
