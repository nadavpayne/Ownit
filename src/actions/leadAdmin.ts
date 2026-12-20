"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminEmail, isEmailConfigured, sendEmail } from "@/lib/email";
import { buyerLeadForwardedEmail, buyerSuggestionsEmail, sellerForwardedLeadEmail } from "@/lib/leadEmails";
import { resolveContact } from "@/lib/queries";
import { LEAD_STATUS_LABELS, MANUAL_STATUSES, type LeadStatusValue } from "@/lib/leads";

export type LeadActionResult = { success: true; warning?: string } | { success: false; error: string };

const NOT_ADMIN: LeadActionResult = { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };
const NOT_FOUND: LeadActionResult = { success: false, error: "הפנייה לא נמצאה" };
const EMAIL_NOT_CONFIGURED = "המייל לא נשלח: שליחת מיילים לא מוגדרת בשרת (RESEND_API_KEY)";

async function adminId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.role === "ADMIN" ? session.user.id : null;
}

function refresh(leadId: string) {
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${leadId}`);
}

export type ForwardInput = {
  subject: string;
  message: string;
  includeContact: boolean;
  personalNote: string;
};

/**
 * Emails the lead to the seller (admin in BCC, replies to the admin). The first
 * send moves the lead to FORWARDED; later sends ("שלח שוב") only log a re-send.
 */
export async function forwardLead(leadId: string, input: ForwardInput): Promise<LeadActionResult> {
  const actorId = await adminId();
  if (!actorId) return NOT_ADMIN;

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          listingNumber: true, category: { select: { slug: true } },
          city: { select: { name: true } },
          contactName: true,
          contactEmail: true,
          contactPhone: true,
          useCustomContact: true,
          seller: { select: { fullName: true, email: true, phone: true } },
        },
      },
    },
  });
  if (!lead) return NOT_FOUND;
  if (!lead.shareConsent) return { success: false, error: "הקונה לא אישר שהפרטים שלו יועברו לבעל העסק" };
  if (!lead.listing) return { success: false, error: "העסק של הפנייה הזו נמחק, אין למי להעביר" };
  if (!isEmailConfigured()) return { success: false, error: EMAIL_NOT_CONFIGURED };

  const seller = resolveContact(lead.listing);
  if (!seller.email) return { success: false, error: "למוכר אין כתובת מייל" };

  const { subject, html } = sellerForwardedLeadEmail({
    listing: lead.listing,
    sellerName: seller.name,
    // Contact details always come from the database, never from the browser
    buyer: { fullName: lead.fullName, phone: lead.phone, email: lead.email },
    message: input.message.slice(0, 2000),
    includeContact: input.includeContact,
    personalNote: input.personalNote.slice(0, 1000),
    subject: input.subject.slice(0, 200),
  });

  const admin = adminEmail();
  const result = await sendEmail(seller.email, subject, html, admin ? { bcc: admin, replyTo: admin } : {});
  if (!result.sent) {
    return { success: false, error: "שליחת המייל למוכר נכשלה. שום דבר לא סומן, אפשר לנסות שוב." };
  }

  const isResend = lead.forwardedAt !== null;
  const note = [
    `נשלח אל ${seller.email}${admin ? ` (עותק אל ${admin})` : ""}`,
    `פרטי קשר של הקונה: ${input.includeContact ? "נכללו" : "לא נכללו"}`,
    input.personalNote.trim() ? `הערה למוכר: ${input.personalNote.trim().slice(0, 300)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      forwardedAt: new Date(),
      forwardedById: actorId,
      forwardedWithContact: input.includeContact,
      ...(isResend ? {} : { status: "FORWARDED" }),
      activities: {
        create: isResend
          ? { type: "RESENT", note, actorId }
          : { type: "FORWARDED", fromStatus: lead.status, toStatus: "FORWARDED", note, actorId },
      },
    },
  });
  refresh(leadId);
  // Only on the first forward, after the response, so a slow or failed buyer email can't hold up or undo it
  if (!isResend) {
    const { listing } = lead;
    after(async () => {
      const toBuyer = buyerLeadForwardedEmail(lead.fullName, listing);
      await sendEmail(lead.email, toBuyer.subject, toBuyer.html, admin ? { replyTo: admin } : {});
    });
  }
  return admin ? { success: true } : { success: true, warning: "המייל נשלח, אבל ADMIN_EMAIL לא מוגדר — לא נשלח אליך עותק" };
}

/** Deletes a lead for good, with its activity log (cascade). */
export async function deleteLead(leadId: string): Promise<LeadActionResult> {
  if (!(await adminId())) return NOT_ADMIN;
  const { count } = await prisma.lead.deleteMany({ where: { id: leadId } });
  if (count === 0) return NOT_FOUND;
  refresh(leadId);
  return { success: true };
}

/** Dropdown status change: saved immediately and logged as old → new. */
export async function setLeadStatus(leadId: string, status: string): Promise<LeadActionResult> {
  const actorId = await adminId();
  if (!actorId) return NOT_ADMIN;
  if (!(MANUAL_STATUSES as readonly string[]).includes(status)) return { success: false, error: "סטטוס לא חוקי" };

  const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { status: true } });
  if (!lead) return NOT_FOUND;
  if (lead.status === status) return { success: true };

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      status: status as LeadStatusValue,
      activities: { create: { type: "STATUS_CHANGED", fromStatus: lead.status, toStatus: status as LeadStatusValue, actorId } },
    },
  });
  refresh(leadId);
  return { success: true };
}

/**
 * Called when an admin opens a lead: a NEW lead moves to IN_REVIEW once. The
 * conditional update makes repeated or concurrent calls log it only once.
 */
export async function markLeadOpened(leadId: string): Promise<{ moved: boolean }> {
  const actorId = await adminId();
  if (!actorId) return { moved: false };

  const moved = await prisma.$transaction(async (tx) => {
    const { count } = await tx.lead.updateMany({ where: { id: leadId, status: "NEW" }, data: { status: "IN_REVIEW" } });
    if (count === 0) return false;
    await tx.leadActivity.create({
      data: {
        leadId,
        type: "STATUS_CHANGED",
        fromStatus: "NEW",
        toStatus: "IN_REVIEW",
        note: `אוטומטית — הפנייה נפתחה לראשונה (${LEAD_STATUS_LABELS.IN_REVIEW})`,
        actorId,
      },
    });
    return true;
  });
  if (moved) refresh(leadId);
  return { moved };
}

export async function saveLeadNotes(leadId: string, notes: string): Promise<LeadActionResult> {
  const actorId = await adminId();
  if (!actorId) return NOT_ADMIN;

  const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { internalNotes: true } });
  if (!lead) return NOT_FOUND;
  const next = notes.slice(0, 5000).trim() || null;
  if (next === (lead.internalNotes ?? null)) return { success: true };

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      internalNotes: next,
      activities: {
        create: {
          type: "NOTE_ADDED",
          note: next ? (next.length > 160 ? `${next.slice(0, 160)}…` : next) : "ההערות הפנימיות נמחקו",
          actorId,
        },
      },
    },
  });
  refresh(leadId);
  return { success: true };
}

export async function suggestListings(leadId: string, listingIds: string[]): Promise<LeadActionResult> {
  const actorId = await adminId();
  if (!actorId) return NOT_ADMIN;

  const ids = [...new Set(listingIds)].slice(0, 10);
  if (ids.length === 0) return { success: false, error: "יש לבחור לפחות עסק אחד" };

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { id: true, fullName: true, email: true, listingId: true, suggestedListingIds: true },
  });
  if (!lead) return NOT_FOUND;

  const listings = await prisma.business.findMany({
    where: { id: { in: ids }, status: "PUBLISHED", NOT: lead.listingId ? { id: lead.listingId } : undefined },
    select: { id: true, title: true, price: true, listingNumber: true, category: { select: { slug: true } }, city: { select: { name: true } } },
  });
  if (listings.length !== ids.length) {
    return { success: false, error: "חלק מהעסקים שנבחרו כבר לא זמינים. רעננו ונסו שוב." };
  }

  const { subject, html } = buyerSuggestionsEmail(lead.fullName, listings);
  const result = await sendEmail(lead.email, subject, html);
  if (!result.sent && result.reason === "failed") {
    return { success: false, error: "שליחת המייל לקונה נכשלה. ההצעה לא נשמרה, אפשר לנסות שוב." };
  }

  const titles = listings.map((l) => l.title).join(", ");
  await prisma.lead.update({
    where: { id: leadId },
    data: {
      suggestedListingIds: [...new Set([...lead.suggestedListingIds, ...ids])],
      activities: {
        create: {
          type: "LISTINGS_SUGGESTED",
          note: result.sent ? `הוצעו לקונה במייל: ${titles}` : `הוצעו: ${titles}. ${EMAIL_NOT_CONFIGURED}`,
          actorId,
        },
      },
    },
  });
  refresh(leadId);
  return result.sent ? { success: true } : { success: true, warning: EMAIL_NOT_CONFIGURED };
}

/** New buyer inquiries, for the badge beside "ניהול" in the site header. 0 for anyone but an admin. */
export async function newLeadCount(): Promise<number> {
  if (!(await adminId())) return 0;
  return prisma.lead.count({ where: { status: "NEW" } });
}
