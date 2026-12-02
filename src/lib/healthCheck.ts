import { absoluteUrl } from "@/lib/seo/site";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { formatNumber, PRICE_ON_REQUEST } from "@/lib/format";
import { REVENUE_RANGE_LABELS, type RevenueRangeValue } from "@/lib/financials";
import { incrementViewCount, israelDate, todayInIsrael } from "@/lib/views";
import { getListingPath } from "@/lib/seo/slugs";
import { PRE_REVENUE_CATEGORY_SLUG } from "@/lib/validations/business";

/**
 * Goes through every listing (published, sold and pending) and checks its data,
 * its images and — when the site is reachable — its rendered page. Each run is
 * stored as a HealthCheckRun and admins get an email when new errors show up.
 * Runs three times a day from scripts/check-businesses.ts and on demand from
 * /admin/health.
 */

export type HealthSeverity = "error" | "warning";
export type HealthIssue = {
  businessId: string | null; // null = site-wide
  title: string;
  severity: HealthSeverity;
  code: string;
  message: string;
};

// Lower and upper bounds of each turnover range, inclusive at both ends so a
// value sitting exactly on a boundary isn't flagged
const REVENUE_BOUNDS: Record<RevenueRangeValue, [number, number]> = {
  UP_TO_500K: [0, 500_000],
  FROM_500K_TO_1M: [500_000, 1_000_000],
  FROM_1M_TO_2M: [1_000_000, 2_000_000],
  FROM_2M_TO_4M: [2_000_000, 4_000_000],
  ABOVE_4M: [4_000_000, Number.POSITIVE_INFINITY],
};

// Text that means something failed to render, looked for in the page's visible text
const BROKEN_TEXT = [/\bNaN\b/, /\bundefined\b/, /\[object Object\]/, /Invalid Date/];
const PLACEHOLDER_TEXT = /lorem ipsum|\bTODO\b|placeholder/i;
const STALE_PENDING_DAYS = 3;
const PAGE_TIMEOUT_MS = 60_000; // a dev server compiles a route on its first request
const KEEP_RUNS_DAYS = 60;

const businessSelect = {
  id: true,
  title: true,
  description: true,
  price: true,
  status: true,
  isFeatured: true,
  soldAt: true,
  createdAt: true,
  mainImageUrl: true,
  listingNumber: true, category: { select: { slug: true } },
  city: { select: { name: true } },
  images: { select: { url: true } },
  financials: { select: { revenueRange: true, annualRevenue: true, ownerMonthlyProfit: true, monthlyRent: true, otherMonthlyCosts: true } },
} satisfies Prisma.BusinessSelect;
type CheckedBusiness = Prisma.BusinessGetPayload<{ select: typeof businessSelect }>;

export async function runBusinessHealthCheck({
  baseUrl,
  trigger,
}: {
  baseUrl: string;
  trigger: "schedule" | "manual";
}) {
  const started = Date.now();
  const businesses = await prisma.business.findMany({
    where: { status: { in: ["PUBLISHED", "SOLD", "PENDING"] } },
    select: businessSelect,
    orderBy: { createdAt: "asc" },
  });

  const issues: HealthIssue[] = [];
  const siteUp = await isReachable(baseUrl);

  if (siteUp) {
    for (const route of ["/", "/businesses"]) {
      const res = await fetchWithTimeout(baseUrl + route);
      if (!res || res.status !== 200) {
        issues.push({ businessId: null, title: "האתר", severity: "error", code: "SITE_PAGE", message: `הדף ${route} לא נטען (${res?.status ?? "אין תגובה"})` });
      }
    }
  }

  issues.push(...checkDuplicateTitles(businesses));
  await forEachLimit(businesses, 4, async (business) => {
    issues.push(...checkData(business));
    issues.push(...(await checkImages(business)));
    if (siteUp && business.status !== "PENDING") {
      const pageCheck = await checkPage(business, baseUrl);
      issues.push(...pageCheck.issues);
      // One stable QA visitor counts at most once per business per Israel-local day.
      if (trigger === "schedule" && pageCheck.loaded) await recordQaBusinessView(business.id);
    }
  });

  const previous = await prisma.healthCheckRun.findFirst({ orderBy: { startedAt: "desc" }, select: { issues: true } });
  const run = await prisma.healthCheckRun.create({
    data: {
      trigger,
      durationMs: Date.now() - started,
      businessCount: businesses.length,
      errorCount: issues.filter((i) => i.severity === "error").length,
      warningCount: issues.filter((i) => i.severity === "warning").length,
      pagesChecked: siteUp,
      issues: issues as unknown as Prisma.InputJsonValue,
    },
  });

  await emailNewErrors(issues, (previous?.issues as HealthIssue[] | undefined) ?? [], baseUrl);
  await prisma.healthCheckRun.deleteMany({ where: { startedAt: { lt: new Date(Date.now() - KEEP_RUNS_DAYS * 86_400_000) } } });
  return run;
}

/** Data-only checks for one listing (exported for testing). */
export function checkData(b: CheckedBusiness): HealthIssue[] {
  const issues: HealthIssue[] = [];
  const add = (severity: HealthSeverity, code: string, message: string) =>
    issues.push({ businessId: b.id, title: b.title, severity, code, message });
  const isLive = b.status === "PUBLISHED";
  // null: the seller chose not to disclose the price, which is fine
  const price = b.price == null ? null : Number(b.price);

  if (b.title.trim().length < 3) add("error", "TITLE", "חסרה כותרת לעסק");
  if (b.description.trim().length < 40) add("warning", "DESCRIPTION", "התיאור קצר מאוד (פחות מ-40 תווים)");
  if (PLACEHOLDER_TEXT.test(`${b.title} ${b.description}`)) add("warning", "PLACEHOLDER", "בכותרת או בתיאור יש טקסט זמני (lorem / TODO)");

  if (price != null && !(price > 0)) add("error", "PRICE", "המחיר אפס או שלילי");
  else if (price != null && price > 100_000_000) add("warning", "PRICE", `מחיר חריג: ${formatNumber(price)} ₪`);

  if (isLive && !b.mainImageUrl) add("error", "MAIN_IMAGE", "אין תמונה ראשית — הכרטיס יוצג בלי תמונה");
  if (b.status === "SOLD" && !b.soldAt) add("warning", "SOLD_DATE", "מסומן כנמכר אבל בלי תאריך מכירה");
  if (b.status === "PUBLISHED" && b.soldAt) add("warning", "SOLD_DATE", "יש תאריך מכירה אבל העסק עדיין מסומן כפעיל");
  if (b.isFeatured && !isLive) add("warning", "FEATURED", "מסומן כעסק נבחר אבל אינו מפורסם — לא יוצג בנבחרים");

  if (b.status === "PENDING") {
    const days = Math.floor((Date.now() - b.createdAt.getTime()) / 86_400_000);
    if (days >= STALE_PENDING_DAYS) add("warning", "STALE_PENDING", `ממתין לאישור כבר ${days} ימים`);
  }

  const f = b.financials;
  if (isLive && !f?.revenueRange && b.category.slug !== PRE_REVENUE_CATEGORY_SLUG) add("warning", "REVENUE_RANGE", "חסר טווח מחזור שנתי — לא יוצג בכרטיס");
  if (f) {
    for (const [field, label] of [["annualRevenue", "מחזור שנתי"], ["ownerMonthlyProfit", "רווח חודשי"], ["monthlyRent", "שכירות"], ["otherMonthlyCosts", "עלויות תפעול"]] as const) {
      const value = f[field];
      if (value != null && value < 0) add("error", "NEGATIVE_AMOUNT", `${label} שלילי (${formatNumber(value)})`);
    }
    if (f.revenueRange && f.annualRevenue != null) {
      const [low, high] = REVENUE_BOUNDS[f.revenueRange];
      if (f.annualRevenue < low || f.annualRevenue > high) {
        add("error", "REVENUE_MISMATCH", `המחזור המדויק (${formatNumber(f.annualRevenue)} ₪) לא בטווח שמוצג לקונים (${REVENUE_RANGE_LABELS[f.revenueRange]})`);
      }
    }
    if (f.ownerMonthlyProfit != null && f.annualRevenue != null && f.ownerMonthlyProfit * 12 > f.annualRevenue) {
      add("warning", "PROFIT_ABOVE_REVENUE", "הרווח השנתי לבעלים גבוה מהמחזור השנתי");
    }
  }
  return issues;
}

/** For the admin line on a business page: how often it was checked today and what the last run found. */
export async function getBusinessHealthSummary(businessId: string) {
  // Three runs a day, so the last dozen always cover today
  const runs = await prisma.healthCheckRun.findMany({
    orderBy: { startedAt: "desc" },
    take: 12,
    select: { startedAt: true, issues: true },
  });
  if (runs.length === 0) return null;
  const today = israelDate();
  return {
    lastRunAt: runs[0].startedAt,
    runsToday: runs.filter((run) => israelDate(run.startedAt) === today).length,
    issues: ((runs[0].issues as HealthIssue[] | null) ?? []).filter((issue) => issue.businessId === businessId),
  };
}

function checkDuplicateTitles(businesses: CheckedBusiness[]): HealthIssue[] {
  const byTitle = new Map<string, CheckedBusiness[]>();
  for (const b of businesses.filter((b) => b.status === "PUBLISHED")) {
    const key = b.title.trim();
    byTitle.set(key, [...(byTitle.get(key) ?? []), b]);
  }
  return [...byTitle.values()]
    .filter((group) => group.length > 1)
    .flatMap((group) =>
      group.map((b) => ({ businessId: b.id, title: b.title, severity: "warning" as const, code: "DUPLICATE", message: `יש ${group.length} עסקים מפורסמים עם אותה כותרת` }))
    );
}

async function checkImages(b: CheckedBusiness): Promise<HealthIssue[]> {
  const urls = [b.mainImageUrl, ...b.images.map((i) => i.url)].filter((u): u is string => !!u);
  const broken: string[] = [];
  for (const url of urls) {
    // Site-relative paths are checked over HTTP too (no file system on Cloudflare Workers)
    const res = await fetchWithTimeout(url.startsWith("/") ? absoluteUrl(url) : url, { method: "HEAD" }, 15_000);
    if (!res || res.status >= 400) broken.push(url);
  }
  return broken.map((url) => ({
    businessId: b.id,
    title: b.title,
    severity: "error" as const,
    code: "IMAGE",
    // LRI…PDI keep the path left-to-right inside the Hebrew sentence
    message: `תמונה לא נמצאה: ⁦${url}⁩`,
  }));
}

async function checkPage(b: CheckedBusiness, baseUrl: string): Promise<{ issues: HealthIssue[]; loaded: boolean }> {
  const issues: HealthIssue[] = [];
  const add = (severity: HealthSeverity, code: string, message: string) =>
    issues.push({ businessId: b.id, title: b.title, severity, code, message });

  const res = await fetchWithTimeout(`${baseUrl}${getListingPath(b)}`);
  if (!res || res.status !== 200) {
    add("error", "PAGE", res ? `דף העסק מחזיר שגיאה ${res.status}` : "דף העסק לא נטען (אין תגובה מהשרת)");
    return { issues, loaded: false };
  }

  const text = visibleText(await res.text());
  if (!text.includes(b.title.trim())) add("error", "PAGE_TITLE", "שם העסק לא מופיע בדף");
  const priceText = b.price == null ? PRICE_ON_REQUEST : formatNumber(Number(b.price));
  if (!text.includes(priceText)) add("error", "PAGE_PRICE", "המחיר לא מופיע בדף");
  const broken = BROKEN_TEXT.find((re) => re.test(text));
  if (broken) add("error", "PAGE_BROKEN_TEXT", `בדף מופיע טקסט שבור ("${text.match(broken)?.[0]}")`);
  return { issues, loaded: true };
}

async function recordQaBusinessView(businessId: string) {
  const { count } = await prisma.businessView.createMany({
    data: [{ businessId, visitorId: "qa-agent:github-actions", day: todayInIsrael() }],
    skipDuplicates: true,
  });
  if (count > 0) await incrementViewCount(businessId);
}

/** The page's readable text: scripts, styles and tags removed, common entities decoded. */
function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

async function emailNewErrors(issues: HealthIssue[], previous: HealthIssue[], baseUrl: string) {
  // Only problems that weren't there on the last run, so the same issue doesn't
  // arrive three times a day
  const key = (i: HealthIssue) => `${i.businessId}:${i.code}:${i.message}`;
  const seen = new Set(previous.filter((i) => i.severity === "error").map(key));
  const fresh = issues.filter((i) => i.severity === "error" && !seen.has(key(i)));
  if (fresh.length === 0) return;

  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { email: true } });
  const rows = fresh
    .map((i) => `<li><b>${escapeHtml(i.title)}</b>: ${escapeHtml(i.message)}</li>`)
    .join("");
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif">
    <p>בדיקת התקינות מצאה ${fresh.length} בעיות חדשות באתר:</p><ul>${rows}</ul>
    <p><a href="${baseUrl}/admin/health">לדוח המלא</a></p></div>`;
  for (const { email } of admins) {
    await sendEmail(email, `Ownit: נמצאו ${fresh.length} בעיות חדשות באתר`, html);
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function isReachable(baseUrl: string): Promise<boolean> {
  const res = await fetchWithTimeout(baseUrl + "/", {}, PAGE_TIMEOUT_MS);
  return !!res;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = PAGE_TIMEOUT_MS): Promise<Response | null> {
  try {
    return await fetch(url, { ...init, redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(ms) });
  } catch {
    return null;
  }
}

async function forEachLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await fn(items[next++]);
  });
  await Promise.all(workers);
}
