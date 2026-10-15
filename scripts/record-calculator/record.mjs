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

import { chromium } from "playwright";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out", "calculator-reel");
let BASE = (process.env.RECORD_BASE_URL || "http://localhost:3001").replace(/\/$/, "");
const EMAIL = process.env.OWNIT_TEST_EMAIL;
const PASSWORD = process.env.OWNIT_TEST_PASSWORD;
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";

// 9:16 phone viewport ~390px wide; DPR chosen so frames come out 1080 wide
const VIEWPORT = { width: 390, height: 693 };
const DPR = 1080 / 390;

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

const TYPE_DELAY = 50; // ms per character
const SHORT = 400; // pause after each input
const LONG = 1000; // the two allowed long pauses

if (!EMAIL || !PASSWORD) {
  console.error("Set OWNIT_TEST_EMAIL and OWNIT_TEST_PASSWORD in .env");
  process.exit(1);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Dev server: use the one running on BASE, or start one for the recording

async function isUp(url) {
  try {
    const res = await fetch(`${url}/login`, { signal: AbortSignal.timeout(60_000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await isUp(BASE)) return null;
  // Next.js allows one dev server per folder: reuse the one another terminal started
  try {
    const { appUrl } = JSON.parse(fs.readFileSync(path.join(ROOT, ".next", "dev", "lock"), "utf8"));
    if (appUrl && (await isUp(appUrl))) {
      BASE = appUrl.replace(/\/$/, "");
      console.log(`Using the running dev server at ${BASE}`);
      return null;
    }
  } catch {
    // no lock file: nothing running
  }
  const port = new URL(BASE).port || "3001";
  console.log(`Starting a dev server on port ${port}…`);
  const child = spawn(`npx next dev -p ${port}`, { cwd: ROOT, shell: true, stdio: "ignore" });
  for (let i = 0; i < 90; i++) {
    if (await isUp(BASE)) return child;
    await wait(2000);
  }
  child.kill();
  throw new Error(`Dev server didn't come up on ${BASE}`);
}

// ---------------------------------------------------------------------------
// Injected into every page: hides the accessibility widget, dev overlays and
// scrollbars from the first frame; draws the tap cursor, the select sheet and captions.

// Runs in the page (passed to addInitScript), so it may only use browser APIs
function recorderInit() {
  const css = `
    .a11y-widget, .a11y-widget-button, nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }
    html { scrollbar-width: none !important; }
    ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    #__rec_cursor { position: fixed; left: 0; top: 0; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 9999px;
      background: rgba(255,255,255,.38); border: 2.5px solid rgba(15,23,42,.62); box-shadow: 0 2px 10px rgba(15,23,42,.28);
      z-index: 2147483647; pointer-events: none; opacity: 0; transition: transform var(--rec-move, 280ms) cubic-bezier(.22,.8,.24,1), opacity 160ms, scale 120ms; }
    #__rec_cursor.down { scale: .82; }
    .__rec_ripple { position: fixed; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 9999px; border: 3px solid rgba(234,88,12,.85);
      z-index: 2147483646; pointer-events: none; animation: __rec_ripple 480ms ease-out forwards; }
    @keyframes __rec_ripple { from { transform: scale(.4); opacity: .9; } to { transform: scale(2.1); opacity: 0; } }
    #__rec_tick { position: fixed; left: 0; bottom: 0; width: 1px; height: 1px; z-index: 2147483645; pointer-events: none; opacity: .004; }
    #__rec_sheet_backdrop { position: fixed; inset: 0; background: rgba(15,23,42,.35); z-index: 2147483600; opacity: 0; transition: opacity 220ms; }
    #__rec_sheet { position: fixed; inset-inline: 0; bottom: 0; z-index: 2147483601; background: #fff; border-radius: 18px 18px 0 0;
      box-shadow: 0 -8px 30px rgba(15,23,42,.25); transform: translateY(100%); transition: transform 260ms cubic-bezier(.22,.8,.24,1); direction: rtl; font-family: inherit; }
    #__rec_sheet .grip { width: 40px; height: 5px; border-radius: 9999px; background: #cbd5e1; margin: 8px auto 4px; }
    #__rec_sheet .title { font-weight: 700; font-size: 15px; color: #0f172a; padding: 6px 20px 10px; border-bottom: 1px solid #e2e8f0; }
    #__rec_sheet ul { list-style: none; margin: 0; padding: 4px 0 18px; max-height: 330px; overflow: hidden; }
    #__rec_sheet li { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; font-size: 15px; color: #1e293b; }
    #__rec_sheet li.sel { background: #fff7ed; color: #c2410c; font-weight: 700; }
    #__rec_caption { position: fixed; top: 76px; left: 14px; right: 66px; z-index: 2147483500; pointer-events: none; display: flex; justify-content: center;
      transition: opacity 220ms, transform 220ms; opacity: 0; transform: translateY(-6px); }
    #__rec_caption span { background: #ea580c; color: #fff; font-weight: 800; font-size: 19px; line-height: 1.3; padding: 9px 16px; border-radius: 14px;
      box-shadow: 0 6px 18px rgba(234,88,12,.35); text-align: center; direction: rtl; font-family: inherit; }
  `;

  function setup() {
    if (document.getElementById("__rec_style")) return;
    const style = document.createElement("style");
    style.id = "__rec_style";
    style.textContent = css;
    document.head.appendChild(style);
    for (const id of ["__rec_cursor", "__rec_tick"]) {
      const el = document.createElement("div");
      el.id = id;
      document.body.appendChild(el);
    }
    // Repaint an invisible pixel every frame, so the screencast delivers a steady frame stream
    let n = 0;
    const tick = document.getElementById("__rec_tick");
    (function loop() { n = (n + 1) % 2; tick.style.background = n ? "#000" : "#fff"; requestAnimationFrame(loop); })();
  }

  window.__rec = {
    move(x, y, ms) {
      const c = document.getElementById("__rec_cursor");
      c.style.setProperty("--rec-move", ms + "ms");
      c.style.opacity = "1";
      c.style.transform = "translate(" + x + "px," + y + "px)";
    },
    place(x, y) {
      const c = document.getElementById("__rec_cursor");
      c.style.setProperty("--rec-move", "0ms");
      c.style.transform = "translate(" + x + "px," + y + "px)";
    },
    hide() { document.getElementById("__rec_cursor").style.opacity = "0"; },
    tap(x, y) {
      const c = document.getElementById("__rec_cursor");
      c.classList.add("down");
      setTimeout(() => c.classList.remove("down"), 140);
      const r = document.createElement("div");
      r.className = "__rec_ripple";
      r.style.left = x + "px";
      r.style.top = y + "px";
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 520);
    },
    smoothScrollTo(target, ms) {
      return new Promise((resolve) => {
        const start = window.scrollY, delta = target - start, t0 = performance.now();
        const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        (function step(now) {
          const t = Math.min(1, (now - t0) / ms);
          window.scrollTo(0, start + delta * ease(t));
          if (t < 1) requestAnimationFrame(step);
          else resolve();
        })(t0);
      });
    },
    // Lookalike of the phone's native picker for a <select> (the real one isn't captured on video)
    openSheet(title, options, target) {
      const bd = document.createElement("div");
      bd.id = "__rec_sheet_backdrop";
      const sheet = document.createElement("div");
      sheet.id = "__rec_sheet";
      const idx = Math.max(0, options.indexOf(target));
      const from = Math.max(0, Math.min(idx - 3, options.length - 7));
      sheet.innerHTML = '<div class="grip"></div><div class="title"></div><ul></ul>';
      sheet.querySelector(".title").textContent = title;
      const ul = sheet.querySelector("ul");
      options.slice(from, from + 7).forEach((o) => {
        const li = document.createElement("li");
        li.textContent = o;
        if (o === target) li.dataset.target = "1";
        ul.appendChild(li);
      });
      document.body.append(bd, sheet);
      requestAnimationFrame(() => requestAnimationFrame(() => { bd.style.opacity = "1"; sheet.style.transform = "translateY(0)"; }));
    },
    markSheet() {
      const li = document.querySelector('#__rec_sheet li[data-target]');
      li.classList.add("sel");
      li.insertAdjacentHTML("beforeend", "<span>✓</span>");
    },
    closeSheet() {
      const bd = document.getElementById("__rec_sheet_backdrop"), sheet = document.getElementById("__rec_sheet");
      if (!sheet) return;
      bd.style.opacity = "0";
      sheet.style.transform = "translateY(100%)";
      setTimeout(() => { bd.remove(); sheet.remove(); }, 300);
    },
    caption(text) {
      let el = document.getElementById("__rec_caption");
      if (!el) {
        el = document.createElement("div");
        el.id = "__rec_caption";
        el.innerHTML = "<span></span>";
        document.body.appendChild(el);
      }
      if (!text) { el.style.opacity = "0"; return; }
      el.querySelector("span").textContent = text;
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
}

// ---------------------------------------------------------------------------
// Screencast recorder: frames only count while "rolling"; pausing cuts (e.g. page loads)

class Recorder {
  constructor(cdp, dir) {
    this.cdp = cdp;
    this.dir = dir;
    this.rolling = false;
    this.segments = [];
    this.current = null;
    this.count = 0;
    cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
      this.cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      if (!this.rolling) return;
      const t = metadata.timestamp ? metadata.timestamp * 1000 : Date.now();
      if (t < this.current.start) return;
      const file = path.join(this.dir, `f${String(this.count++).padStart(6, "0")}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      this.current.frames.push({ t, file });
    });
  }
  async begin() {
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, everyNthFrame: 1 });
  }
  async end() {
    await this.cdp.send("Page.stopScreencast").catch(() => {});
  }
  roll() {
    this.current = { start: Date.now(), frames: [] };
    this.rolling = true;
  }
  cut() {
    if (!this.rolling) return;
    this.rolling = false;
    this.current.end = Date.now();
    if (this.current.frames.length) this.segments.push(this.current);
    this.current = null;
  }
  /** ffmpeg concat list with each frame's real on-screen duration */
  writeConcat(listFile) {
    const lines = [];
    let total = 0;
    let last = null;
    for (const seg of this.segments) {
      seg.frames.forEach((f, i) => {
        const next = seg.frames[i + 1]?.t ?? seg.end;
        const d = Math.max(1, next - f.t) / 1000;
        total += d;
        lines.push(`file '${f.file.replace(/\\/g, "/")}'`, `duration ${d.toFixed(4)}`);
        last = f.file;
      });
    }
    lines.push(`file '${last.replace(/\\/g, "/")}'`);
    fs.writeFileSync(listFile, lines.join("\n"));
    return total;
  }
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

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: DPR,
    isMobile: true,
    hasTouch: true,
    locale: "he-IL",
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  });
  await context.addInitScript(recorderInit);
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);

  // Log in before anything is recorded
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator("#email").fill(EMAIL);
  await page.locator("#password").fill(PASSWORD);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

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

  // --- helpers that act like a finger ---
  const headerH = await page.evaluate(() => document.querySelector("header")?.getBoundingClientRect().height ?? 64);
  const centerOf = async (locator) => {
    const b = await locator.boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: b };
  };
  const ensureVisible = async (locator, { bottomReserve = 110, ms = 320 } = {}) => {
    const b = await locator.boundingBox();
    const top = headerH + 12;
    const bottom = VIEWPORT.height - bottomReserve;
    let delta = 0;
    if (b.y < top) delta = b.y - top;
    else if (b.y + b.height > bottom) delta = b.y + b.height - bottom;
    if (Math.abs(delta) > 2) {
      const y = await page.evaluate(() => window.scrollY);
      await page.evaluate(([to, d]) => window.__rec.smoothScrollTo(to, d), [y + delta, ms]);
    }
  };
  const moveTo = async (x, y, ms = 200) => {
    await page.evaluate(([x, y, ms]) => window.__rec.move(x, y, ms), [x, y, ms]);
    await wait(ms);
  };
  // Tap animation only (no click)
  const fakeTap = async (locator, opts) => {
    await ensureVisible(locator, opts);
    const { x, y } = await centerOf(locator);
    await moveTo(x, y);
    await page.evaluate(([x, y]) => window.__rec.tap(x, y), [x, y]);
    await wait(90);
    return { x, y };
  };
  const tap = async (locator, opts) => {
    const { x, y } = await fakeTap(locator, opts);
    await page.mouse.click(x, y);
  };
  // One call, so the per-key delay isn't stretched by a round trip per character
  const type = (text) => page.keyboard.type(text, { delay: TYPE_DELAY });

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
  await page.evaluate(() => (document.getElementById("__rec_cursor").style.opacity = "1"));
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
  await page.evaluate(([x, y]) => window.__rec.place(x, y + 60), [gx, gy]);
  rec.roll();
  await scene("s2");
  await wait(100);
  await fakeTap(groupSel);
  const groupOptions = await groupSel.locator("option").evaluateAll((os) => os.filter((o) => o.value).map((o) => o.textContent.trim()));
  await page.evaluate(([opts, target]) => window.__rec.openSheet("תחום העסק", opts, target), [groupOptions, VALUES.group]);
  await wait(320);
  const target = page.locator("#__rec_sheet li[data-target]");
  const t = await centerOf(target);
  await moveTo(t.x, t.y, 220);
  await page.evaluate(([x, y]) => window.__rec.tap(x, y), [t.x, t.y]);
  await page.evaluate(() => window.__rec.markSheet());
  await wait(200);
  await page.evaluate(() => window.__rec.closeSheet());
  await groupSel.selectOption({ label: VALUES.group });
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

  // On-camera seconds per scene: overlap of each scene's span with the recorded segments
  const timings = {};
  marks.forEach((m, i) => {
    const end = marks[i + 1]?.t ?? Infinity;
    const ms = rec.segments.reduce((sum, seg) => sum + Math.max(0, Math.min(end, seg.end) - Math.max(m.t, seg.start)), 0);
    timings[m.name] = ms / 1000;
  });
  await rec.end();

  // Encode
  const list = path.join(OUT, `frames-${label}.txt`);
  const total = rec.writeConcat(list);
  const file = path.join(OUT, captions ? "calculator-reel-captions.mp4" : "calculator-reel.mp4");
  execFileSync(FFMPEG, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", list,
    "-vf", "scale=1080:1920:flags=lanczos,format=yuv420p",
    "-r", "30", "-fps_mode", "cfr",
    "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high",
    "-movflags", "+faststart", "-an", file,
  ]);
  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.rmSync(list, { force: true });

  await browser.close();
  return { file, total, timings, ranges: { hook: hookRange, afterBasics: firstRange, afterQuestions: secondRange } };
}

// ---------------------------------------------------------------------------

fs.mkdirSync(OUT, { recursive: true });
const server = await ensureServer();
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
  server?.kill();
}
