// Shared pieces of the calculator reel recorders (record.mjs, record-full.mjs):
// the in-page overlay (tap cursor, select sheet, captions, end card), the CDP
// screencast recorder, finger-like helpers and the ffmpeg encode.

import { chromium } from "playwright";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// 9:16 phone viewport ~390px wide; DPR chosen so frames come out 1080 wide
export const VIEWPORT = { width: 390, height: 693 };
export const DPR = 1080 / 390;

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Dev server: use the one running on base, or start one for the recording

async function isUp(url) {
  try {
    const res = await fetch(`${url}/login`, { signal: AbortSignal.timeout(60_000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Returns { base, child }: the URL to record and the dev server started for it (if any). */
export async function ensureServer(root, base) {
  if (await isUp(base)) return { base, child: null };
  // Next.js allows one dev server per folder: reuse the one another terminal started
  try {
    const { appUrl } = JSON.parse(fs.readFileSync(path.join(root, ".next", "dev", "lock"), "utf8"));
    if (appUrl && (await isUp(appUrl))) {
      console.log(`Using the running dev server at ${appUrl}`);
      return { base: appUrl.replace(/\/$/, ""), child: null };
    }
  } catch {
    // no lock file: nothing running
  }
  const port = new URL(base).port || "3001";
  console.log(`Starting a dev server on port ${port}…`);
  const child = spawn(`npx next dev -p ${port}`, { cwd: root, shell: true, stdio: "ignore" });
  for (let i = 0; i < 90; i++) {
    if (await isUp(base)) return { base, child };
    await wait(2000);
  }
  child.kill();
  throw new Error(`Dev server didn't come up on ${base}`);
}

// ---------------------------------------------------------------------------
// Injected into every page: hides the accessibility widget, dev overlays and
// scrollbars from the first frame; draws the tap cursor, the select sheet, captions
// and the end card.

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
    #__rec_end { position: fixed; inset: 0; z-index: 2147483640; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
      background: #fff; direction: rtl; font-family: inherit; text-align: center; padding: 0 28px; opacity: 0; transition: opacity 350ms; }
    #__rec_end img { width: 190px; height: auto; transform: translateY(10px) scale(.94); transition: transform 600ms cubic-bezier(.22,.8,.24,1); }
    #__rec_end .h { font-size: 26px; font-weight: 800; color: #0f172a; line-height: 1.25; margin-top: 18px; }
    #__rec_end .p { font-size: 16px; color: #475569; }
    #__rec_end .url { margin-top: 14px; background: #ea580c; color: #fff; font-weight: 800; font-size: 20px; padding: 11px 22px; border-radius: 9999px;
      box-shadow: 0 8px 22px rgba(234,88,12,.35); direction: ltr; }
    #__rec_end > * { opacity: 0; transform: translateY(8px); transition: opacity 400ms, transform 400ms cubic-bezier(.22,.8,.24,1); }
    #__rec_end.in > * { opacity: 1; transform: none; }
    #__rec_end.in img { transform: none; }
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
    show() { document.getElementById("__rec_cursor").style.opacity = "1"; },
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
    // Closing card: the site's logo, a line or two and the address
    endCard({ logo, headline, sub, url }) {
      const el = document.createElement("div");
      el.id = "__rec_end";
      el.innerHTML = '<img alt=""><div class="h"></div><div class="p"></div><div class="url"></div>';
      el.querySelector("img").src = logo;
      el.querySelector(".h").textContent = headline;
      el.querySelector(".p").textContent = sub;
      el.querySelector(".url").textContent = url;
      document.body.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.style.opacity = "1";
        setTimeout(() => el.classList.add("in"), 120);
      }));
    },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
}

// ---------------------------------------------------------------------------
// A phone-sized browser with the overlay injected

export async function launchPhone({ channel } = {}) {
  // channel "chromium" = Chrome's new headless mode, which the live site's bot check lets through
  const browser = await chromium.launch(channel ? { channel } : {});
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
  return { browser, context, page };
}

export async function logIn(page, base, email, password) {
  await page.goto(`${base}/login`, { waitUntil: "networkidle" });
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

// ---------------------------------------------------------------------------
// Screencast recorder: frames only count while "rolling"; pausing cuts (e.g. page loads)

export class Recorder {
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
  /** On-camera seconds per scene: overlap of each scene's span with the recorded segments */
  timings(marks) {
    const out = {};
    marks.forEach((m, i) => {
      const end = marks[i + 1]?.t ?? Infinity;
      const ms = this.segments.reduce((sum, seg) => sum + Math.max(0, Math.min(end, seg.end) - Math.max(m.t, seg.start)), 0);
      out[m.name] = ms / 1000;
    });
    return out;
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
  /** Encodes the recorded segments to 1080×1920 30fps H.264; returns the length in seconds */
  encode(ffmpeg, listFile, file) {
    const total = this.writeConcat(listFile);
    execFileSync(ffmpeg, [
      "-y", "-hide_banner", "-loglevel", "error",
      "-f", "concat", "-safe", "0", "-i", listFile,
      // setsar: the 693px-tall viewport gives 1919px frames, so mark the stretched pixels square
      "-vf", "scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p",
      "-r", "30", "-fps_mode", "cfr",
      "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high",
      "-movflags", "+faststart", "-an", file,
    ]);
    fs.rmSync(listFile, { force: true });
    return total;
  }
}

// ---------------------------------------------------------------------------
// Helpers that act like a finger

export async function fingerHelpers(page, { typeDelay = 50 } = {}) {
  const headerH = await page.evaluate(() => document.querySelector("header")?.getBoundingClientRect().height ?? 64);
  const centerOf = async (locator) => {
    const b = await locator.boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: b };
  };
  const scrollTo = (to, ms) => page.evaluate(([to, ms]) => window.__rec.smoothScrollTo(to, ms), [to, ms]);
  const scrollY = () => page.evaluate(() => window.scrollY);
  const ensureVisible = async (locator, { bottomReserve = 110, ms = 320 } = {}) => {
    const b = await locator.boundingBox();
    const top = headerH + 12;
    const bottom = VIEWPORT.height - bottomReserve;
    let delta = 0;
    if (b.y < top) delta = b.y - top;
    else if (b.y + b.height > bottom) delta = b.y + b.height - bottom;
    if (Math.abs(delta) > 2) await scrollTo((await scrollY()) + delta, ms);
  };
  const moveTo = async (x, y, ms = 200) => {
    await page.evaluate(([x, y, ms]) => window.__rec.move(x, y, ms), [x, y, ms]);
    await wait(ms);
  };
  const place = (x, y) => page.evaluate(([x, y]) => window.__rec.place(x, y), [x, y]);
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
  const type = (text) => page.keyboard.type(text, { delay: typeDelay });
  /** Picks a <select> option through the lookalike phone sheet, then sets the real value */
  const pickFromSheet = async (select, title, label) => {
    await fakeTap(select);
    const options = await select.locator("option").evaluateAll((os) => os.filter((o) => o.value).map((o) => o.textContent.trim()));
    await page.evaluate(([title, opts, target]) => window.__rec.openSheet(title, opts, target), [title, options, label]);
    await wait(320);
    const t = await centerOf(page.locator("#__rec_sheet li[data-target]"));
    await moveTo(t.x, t.y, 220);
    await page.evaluate(([x, y]) => window.__rec.tap(x, y), [t.x, t.y]);
    await page.evaluate(() => window.__rec.markSheet());
    await wait(200);
    await page.evaluate(() => window.__rec.closeSheet());
    await select.selectOption({ label });
  };
  return { headerH, centerOf, scrollTo, scrollY, ensureVisible, moveTo, place, fakeTap, tap, type, pickFromSheet };
}
