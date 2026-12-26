import { prisma } from "@/lib/prisma";
import { adminEmail, sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/html";
import { button, layout, row, siteUrl, table } from "@/lib/leadEmails";
import { getListingPath, type ListingPathData } from "@/lib/seo/slugs";
import { notifyMatchingSavedSearches } from "@/lib/savedSearchAlerts";
import { completedAt, daysBetween, isBuyerAlertDay, isReportDay } from "@/lib/planSchedule";
import { MIN_INQUIRIES } from "@/lib/pricing";

// Server only. Once a day (worker.ts → /api/cron/plans): what the packages promise by email.
// shortcut: "due today" is worked out from the dates and not recorded, so a missed day is skipped
// and a second run on the same day sends again. Record the sends if that ever happens in practice.

const DAY_MS = 24 * 60 * 60 * 1000;

export async function sendPlanEmails(now = new Date()) {
  const listings = await prisma.business.findMany({
    where: { status: "PUBLISHED", billingStatus: "paid", planStartsAt: { not: null }, planEndsAt: { not: null } },
    select: {
      id: true, listingNumber: true, title: true, price: true, type: true, cityId: true, categoryId: true,
      tier: true, planAmount: true, planStartsAt: true, planEndsAt: true,
      category: { select: { groupId: true, slug: true } },
      city: { select: { name: true } },
      contactEmail: true, useCustomContact: true,
      seller: { select: { fullName: true, email: true } },
      // An inquiry counts once the team passed it to the seller
      leads: { where: { forwardedAt: { not: null } }, select: { forwardedAt: true } },
    },
  });

  const sent = { buyerAlerts: 0, reports: 0, completed: 0, failed: 0 };
  for (const listing of listings) {
    const start = listing.planStartsAt!;
    const end = listing.planEndsAt!;
    // The minimum-inquiries promise belongs to packages that were paid for, not to the free ones of December 2026
    const promised = (listing.planAmount ?? 0) > 0;
    const forwarded = listing.leads.map((l) => l.forwardedAt!).filter((at) => at >= start);
    const done = promised ? completedAt(end, forwarded) : end;

    // One listing's failure must not stop the others
    try {
      if (end > now && isBuyerAlertDay(listing.tier, start, now)) {
        sent.buyerAlerts += await notifyMatchingSavedSearches(listing, { again: true });
      }

      if (isReportDay(start, now) && (!done || daysBetween(done, now) <= 0)) {
        const since = new Date(now.getTime() - 30 * DAY_MS);
        const views = await prisma.businessView.count({ where: { businessId: listing.id, createdAt: { gte: since } } });
        const { subject, html } = monthlyReportEmail({
          ...listing,
          views,
          recent: forwarded.filter((at) => at >= since).length,
          total: forwarded.length,
          promised,
          ended: end <= now,
        });
        const to = (listing.useCustomContact && listing.contactEmail) || listing.seller.email;
        if ((await sendEmail(to, subject, html, { replyTo: adminEmail() ?? undefined })).sent) sent.reports++;
      }

      const admin = adminEmail();
      if (admin && promised && done && daysBetween(done, now) === 1) {
        const { subject, html } = planCompletedEmail({ ...listing, total: forwarded.length });
        if ((await sendEmail(admin, subject, html)).sent) sent.completed++;
      }
    } catch (error) {
      sent.failed++;
      console.error("[plans] listing failed", listing.listingNumber, error);
    }
  }
  return sent;
}

type EmailListing = ListingPathData & { title: string; seller: { fullName: string } };

/** To the seller, every 30 days: views and inquiries, and how far the minimum-inquiries promise is. */
export function monthlyReportEmail(
  listing: EmailListing & { views: number; recent: number; total: number; promised: boolean; ended: boolean }
): { subject: string; html: string } {
  const firstName = listing.seller.fullName.trim().split(/\s+/)[0] ?? "";
  const promise =
    listing.promised && listing.total < MIN_INQUIRIES
      ? listing.ended
        ? `<p style="margin:16px 0 0">תקופת החבילה הסתיימה, והמודעה נשארת באתר בלי תשלום נוסף עד הפנייה החמישית.</p>`
        : `<p style="margin:16px 0 0">אם בסוף התקופה יהיו פחות מ-${MIN_INQUIRIES} פניות, המודעה תישאר באתר בלי תשלום נוסף עד הפנייה החמישית.</p>`
      : "";
  return {
    subject: `הדוח החודשי של המודעה שלך: ${listing.title}`,
    html: layout(
      "הדוח החודשי שלך",
      `<p style="margin:0 0 16px">שלום ${escapeHtml(firstName)}, אלה הנתונים של המודעה ב-30 הימים האחרונים.</p>
      ${table([
        row("עסק", escapeHtml(listing.title)),
        row("צפיות במודעה", String(listing.views)),
        row("פניות שהועברו אליך", String(listing.recent)),
        row("סך הכול פניות מתחילת הפרסום", String(listing.total)),
      ])}
      ${promise}
      ${button(`${siteUrl()}${getListingPath(listing)}`, "לצפייה במודעה")}`
    ),
  };
}

/** To the admin, the day after a listing's period ended with enough inquiries (or the last one came in). */
export function planCompletedEmail(listing: EmailListing & { total: number }): { subject: string; html: string } {
  return {
    subject: `חבילה הסתיימה: ${listing.title}`,
    html: layout(
      "חבילת פרסום הסתיימה",
      `<p style="margin:0 0 16px">4 החודשים עברו והמודעה קיבלה לפחות ${MIN_INQUIRIES} פניות. היא עדיין באתר, במיקום בסיסי: אפשר להציע למוכר חידוש, או להסיר אותה בעמוד המודעה.</p>
      ${table([row("עסק", escapeHtml(listing.title)), row("מוכר", escapeHtml(listing.seller.fullName)), row("פניות שהועברו", String(listing.total))])}
      ${button(`${siteUrl()}${getListingPath(listing)}`, "לעמוד המודעה")}`
    ),
  };
}
