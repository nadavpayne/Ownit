// End-to-end check of the valuation calculator embedded in the add-business wizard
// (price step), driving the real pages with Playwright:
//   a) opening the calculator doesn't change the URL, and it starts from the wizard's data
//   b) "השתמש במחיר הזה" fills the price, keeps earlier answers, fills empty financials
//   c) closing without applying (Escape, ✕, backdrop, browser back) changes nothing
//   d) a refresh mid-flow restores the draft
//   e) phone viewport: full-screen sheet, RTL
//   + the standalone /calculator page still works
//
//   npm run test:calculator-embed
//
// Needs a running dev server: TEST_BASE_URL (default http://localhost:3000).
// Nothing is submitted: the walk stops before "פרסום העסק".

import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/$/, "");

const VALUES = {
  title: "מינימרקט שכונתי לבדיקה",
  ageYears: "7",
  group: "קיוסק ומינימרקט",
  region: "מרכז",
  city: "תל אביב-יפו",
  contactName: "בדיקה אוטומטית",
  contactEmail: "test@example.com",
  contactPhone: "0501234567",
  reason: "פרישה",
  revenue: "1200000",
  profit: "13000",
};

const PRICE_HEADING = "מה מחיר המכירה?";
const CALC_TITLE = "מחשבון שווי העסק";

let passed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
}

const next = (page) => page.getByRole("button", { name: "הבא", exact: true }).click();
const back = (page) => page.getByRole("button", { name: "חזרה", exact: true }).click();
const dialog = (page) => page.getByRole("dialog", { name: CALC_TITLE });
const heading = (page, text) => page.getByRole("heading", { name: text, exact: true });

async function pickFromPanel(page, trigger, ...labels) {
  await trigger.click();
  const panelId = await trigger.getAttribute("aria-controls");
  for (const label of labels) {
    const option = label
      ? page.locator(`[id="${panelId}"] button`, { hasText: label }).first()
      : page.locator(`[id="${panelId}"] ul button`).first();
    await option.click();
  }
}

/** Fresh wizard → price step, filling every step on the way. */
async function fillToPriceStep(page) {
  await page.goto(`${BASE}/add-business`);
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();

  await page.getByRole("button", { name: /עסק למכירה/ }).click();
  await next(page);

  // Category: group first, then the first category in it
  await pickFromPanel(page, page.getByRole("button", { name: "קטגוריה" }), VALUES.group, null);
  await next(page);

  await heading(page, "איך נקרא לעסק שלך?").waitFor();
  await page.getByPlaceholder(/פיצריה פעילה/).fill(VALUES.title);
  await page.locator("#businessAgeYears").fill(VALUES.ageYears);
  await next(page);

  await pickFromPanel(page, page.locator("#cityId"), VALUES.region, VALUES.city);
  await next(page);

  await page.locator("#contactName").fill(VALUES.contactName);
  await page.locator("#contactEmail").fill(VALUES.contactEmail);
  await page.locator("#contactPhone").fill(VALUES.contactPhone);
  await next(page);

  await page.getByPlaceholder(/מעבר דירה/).fill(VALUES.reason);
  await next(page);

  await heading(page, PRICE_HEADING).waitFor();
}

async function openCalculator(page) {
  await page.getByRole("button", { name: /חשבו את שווי העסק/ }).click();
  await dialog(page).waitFor();
}

async function expectClosedAndUnchanged(page, url, price) {
  await dialog(page).waitFor({ state: "hidden" });
  assert.equal(page.url(), url, "URL changed");
  await heading(page, PRICE_HEADING).waitFor();
  assert.equal(await page.locator("#price").inputValue(), price, "price changed");
}

async function desktopRun(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "he-IL" });
  const page = await context.newPage();
  await fillToPriceStep(page);
  const url = page.url();

  await check("a) opening the calculator keeps the URL and prefills the wizard's data", async () => {
    await openCalculator(page);
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), CALC_TITLE, "focus not on the title");
    const groupLabel = await page.locator("#calc-groupId option:checked").textContent();
    assert.equal(groupLabel?.trim(), VALUES.group);
    assert.match((await page.locator("#calc-city").getAttribute("aria-label")) ?? "", new RegExp(VALUES.city));
    // 7 years → the "5–10 שנים" chip, with the details section opened for it
    assert.equal(await page.getByRole("button", { name: "5–10 שנים" }).getAttribute("aria-pressed"), "true");
  });

  let applied = "";
  await check("b) applying fills the price and keeps every earlier answer", async () => {
    await page.locator("#calc-annualRevenue").fill(VALUES.revenue);
    await page.locator("#calc-monthlyProfit").fill(VALUES.profit);
    const asking = page.locator("#calc-askingPrice");
    await asking.waitFor();
    applied = await asking.inputValue();
    assert.ok(Number(applied.replace(/\D/g, "")) > 0, "no suggested price");
    await page.getByRole("button", { name: "השתמש במחיר הזה" }).click();

    await expectClosedAndUnchanged(page, url, applied);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "price", "focus not on the price field");

    // Earlier steps are intact
    for (let i = 0; i < 4; i++) await back(page);
    assert.equal(await page.getByPlaceholder(/פיצריה פעילה/).inputValue(), VALUES.title);
    for (let i = 0; i < 4; i++) await next(page);
    assert.equal(await page.locator("#price").inputValue(), applied);
  });

  await check("b) the calculator's figures fill the empty financials fields", async () => {
    await next(page);
    await page.getByPlaceholder(/תארו את העסק/).fill("מינימרקט ותיק עם קהל קבוע בשכונה.");
    await next(page); // images
    await next(page); // financials
    await heading(page, "נתונים פיננסיים").waitFor();
    assert.equal(await page.locator("#annualRevenue").inputValue(), "1,200,000");
    assert.equal(await page.locator("#ownerMonthlyProfit").inputValue(), "13,000");
    assert.equal(await page.locator("#revenueRange").inputValue(), "FROM_1M_TO_2M");
    for (let i = 0; i < 3; i++) await back(page);
    await heading(page, PRICE_HEADING).waitFor();
  });

  await check("c) Escape, ✕, a click outside and the back button close without changing anything", async () => {
    // Escape
    await openCalculator(page);
    await page.locator("#calc-annualRevenue").fill("5000000");
    await page.keyboard.press("Escape");
    await expectClosedAndUnchanged(page, url, applied);

    // ✕
    await openCalculator(page);
    await page.getByRole("button", { name: "סגירת המחשבון בלי לשנות את המחיר" }).click();
    await expectClosedAndUnchanged(page, url, applied);

    // Click on the backdrop
    await openCalculator(page);
    await page.mouse.click(4, 4);
    await expectClosedAndUnchanged(page, url, applied);

    // Browser back
    await openCalculator(page);
    await page.goBack();
    await expectClosedAndUnchanged(page, url, applied);

    // …and the back button doesn't leave the wizard after all that
    assert.equal(new URL(page.url()).pathname, "/add-business");
  });

  await check("d) a refresh mid-flow restores the draft", async () => {
    await page.reload();
    await heading(page, PRICE_HEADING).waitFor();
    assert.equal(await page.locator("#price").inputValue(), applied);
    for (let i = 0; i < 4; i++) await back(page);
    assert.equal(await page.getByPlaceholder(/פיצריה פעילה/).inputValue(), VALUES.title);
  });

  await check("standalone /calculator still works", async () => {
    await page.goto(`${BASE}/calculator`);
    await page.locator("#groupId").selectOption({ label: VALUES.group });
    await page.locator("#annualRevenue").fill(VALUES.revenue);
    await page.locator("#monthlyProfit").fill(VALUES.profit);
    await page.getByText("הערכה גבוהה").waitFor();
    await page.getByRole("button", { name: "פרסום העסק למכירה" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "השתמש במחיר הזה" }).count(), 0);
  });

  await context.close();
}

async function phoneRun(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "he-IL",
  });
  const page = await context.newPage();
  await fillToPriceStep(page);
  const url = page.url();

  await check("e) phone: full-screen RTL sheet, apply works", async () => {
    await openCalculator(page);
    const box = await dialog(page).boundingBox();
    assert.ok(box && box.x <= 0.5 && box.y <= 0.5 && box.width >= 389 && box.height >= 843, `not full screen: ${JSON.stringify(box)}`);
    assert.equal(await dialog(page).evaluate((el) => getComputedStyle(el).direction), "rtl");
    await page.locator("#calc-annualRevenue").fill(VALUES.revenue);
    await page.locator("#calc-monthlyProfit").fill(VALUES.profit);
    const asking = page.locator("#calc-askingPrice");
    await asking.scrollIntoViewIfNeeded();
    const value = await asking.inputValue();
    await page.getByRole("button", { name: "השתמש במחיר הזה" }).click();
    await expectClosedAndUnchanged(page, url, value);
  });

  await context.close();
}

const browser = await chromium.launch();
try {
  await desktopRun(browser);
  await phoneRun(browser);
  console.log(`\nAll ${passed} checks passed`);
} finally {
  await browser.close();
}
