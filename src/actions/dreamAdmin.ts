"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminEmail, sendEmail } from "@/lib/email";
import { dreamMatchesEmail } from "@/lib/dreamEmails";

export type DreamActionResult = { success: true; warning?: string } | { success: false; error: string };

const NOT_ADMIN: DreamActionResult = { success: false, error: "פעולה זו מיועדת למנהלים בלבד" };

async function isAdmin(): Promise<boolean> {
  return (await auth())?.user?.role === "ADMIN";
}

/** The picked ids that are still live listings, at most 10, or null when one is gone. */
async function liveListings(listingIds: string[]) {
  const ids = [...new Set(listingIds)].slice(0, 10);
  const listings = await prisma.business.findMany({
    where: { id: { in: ids }, status: "PUBLISHED" },
    select: { id: true, title: true, price: true, listingNumber: true, category: { select: { slug: true } }, city: { select: { name: true } } },
  });
  return ids.length > 0 && listings.length === ids.length ? listings : null;
}

/** Remembers which listings this buyer already got, so the admin page marks them "נשלח". */
async function recordSent(searchId: string, sentListingIds: string[], ids: string[]) {
  await prisma.savedSearch.update({
    where: { id: searchId },
    data: { sentListingIds: [...new Set([...sentListingIds, ...ids])], lastNotifiedAt: new Date() },
  });
  revalidatePath("/admin/dream");
}

/** Emails the picked listings to the buyer who saved this dream business (replies go to the admin). */
export async function emailDreamMatches(searchId: string, listingIds: string[]): Promise<DreamActionResult> {
  if (!(await isAdmin())) return NOT_ADMIN;
  const search = await prisma.savedSearch.findUnique({
    where: { id: searchId },
    select: { id: true, sentListingIds: true, user: { select: { fullName: true, email: true } } },
  });
  if (!search) return { success: false, error: "הבקשה לא נמצאה" };
  const listings = await liveListings(listingIds);
  if (!listings) return { success: false, error: "יש לבחור עסקים שעדיין מפורסמים באתר. רעננו ונסו שוב." };

  const { subject, html } = dreamMatchesEmail(search.user.fullName, listings);
  const admin = adminEmail();
  const result = await sendEmail(search.user.email, subject, html, admin ? { replyTo: admin } : {});
  if (!result.sent && result.reason === "failed") return { success: false, error: "שליחת המייל נכשלה, אפשר לנסות שוב." };
  if (!result.sent) return { success: false, error: "המייל לא נשלח: שליחת מיילים לא מוגדרת בשרת (RESEND_API_KEY)" };

  await recordSent(search.id, search.sentListingIds, listings.map((l) => l.id));
  return { success: true };
}

/** Marks the picked listings as sent after the admin opened the WhatsApp chat with them. */
export async function markDreamMatchesSent(searchId: string, listingIds: string[]): Promise<DreamActionResult> {
  if (!(await isAdmin())) return NOT_ADMIN;
  const search = await prisma.savedSearch.findUnique({ where: { id: searchId }, select: { id: true, sentListingIds: true } });
  if (!search) return { success: false, error: "הבקשה לא נמצאה" };
  const listings = await liveListings(listingIds);
  if (!listings) return { success: false, error: "יש לבחור עסקים שעדיין מפורסמים באתר" };
  await recordSent(search.id, search.sentListingIds, listings.map((l) => l.id));
  return { success: true };
}
