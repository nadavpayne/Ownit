"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminEmail, sendEmail } from "@/lib/email";
import { adminListingEditedEmail, type ListingChange } from "@/lib/adminEmails";
import { deleteImages, saveImages } from "@/lib/storage";
import { deleteVerificationDocuments } from "@/lib/privateStorage";
import { isOwnBlobImageUrl } from "@/lib/blobConfig";
import { INDEXNOW_LISTING_SELECT, notifyIndexNow, type IndexNowListing } from "@/lib/indexNow";
import { formatNumber, formatPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS, TREND_LABELS, VISIBILITY_OPTIONS } from "@/lib/financials";
import { adminListingSchema, parseListingEdit, PARTNER_TYPE_LABELS, type AdminListingInput } from "@/lib/validations/business";

// "העסקים שלי": what a seller can do with their own listings (an admin can too).
// - Edit: a live listing stays live and the admin gets an email with what changed;
//   a rejected one goes back to waiting for approval.
// - Mark as sold / back on sale: sold listings show under "נמכרו לאחרונה" on the home page.
// - Delete: the listing with its photos and documents. Inquiries stay in the
//   admin's lead history (without the listing).

export type MyBusinessResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

const MAX_PHOTOS = 30;

const EDIT_FIELDS = [
  "title", "categoryId", "cityId", "address", "addressPrivate", "price", "priceHidden", "reasonForSale", "description", "partnerType",
  "contactName", "contactEmail", "contactPhone", "businessAgeYears", "employeeCount", "revenueRange",
  "annualRevenue", "ownerMonthlyProfit", "monthlyRent", "otherMonthlyCosts", "trend", "financialsVisibility",
] as const;

/** The listing, if the signed-in user owns it (or is an admin). */
async function findOwnListing(businessId: string) {
  const session = await auth();
  if (!session?.user) return null;
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { id: true, sellerId: true, status: true },
  });
  if (!business) return null;
  const isAdmin = session.user.role === "ADMIN";
  if (business.sellerId !== session.user.id && !isAdmin) return null;
  return { ...business, isAdmin };
}

/** Rebuilds the pages that show the listing and tells IndexNow. `deleted`: the listing's URL data, loaded before deleting it. */
function refreshListingPages(businessId: string, deleted?: IndexNowListing) {
  notifyIndexNow(businessId, deleted);
  revalidatePath("/businesses/[id]", "page");
  revalidatePath("/my-businesses");
  // Search results and the prerendered home page (recent / featured / sold lists) may show it
  revalidatePath("/businesses");
  revalidatePath("/");
}

/** A photo in the edited order: one the listing already has or just uploaded to Blob, or a file in this request. */
type PhotoEntry = { url: string } | { file: number };

export async function updateBusiness(businessId: string, formData: FormData): Promise<MyBusinessResult> {
  const own = await findOwnListing(businessId);
  if (!own) return { success: false, error: "המודעה לא נמצאה" };

  const current = await prisma.business.findUniqueOrThrow({
    where: { id: businessId },
    select: {
      type: true,
      status: true,
      title: true,
      categoryId: true,
      cityId: true,
      address: true,
      addressPrivate: true,
      price: true,
      reasonForSale: true,
      description: true,
      mainImageUrl: true,
      contactName: true,
      contactEmail: true,
      contactPhone: true,
      isFeatured: true,
      featuredAt: true,
      soldAt: true,
      category: { select: { name: true } },
      city: { select: { name: true } },
      images: { select: { url: true }, orderBy: { order: "asc" } },
      financials: true,
      partnershipDetails: { select: { partnerType: true } },
      seller: { select: { fullName: true, email: true, phone: true } },
    },
  });

  // The listing type can't change (it decides which details the listing has)
  const fields: Record<string, string> = {};
  for (const key of EDIT_FIELDS) {
    const value = formData.get(key);
    if (typeof value === "string") fields[key] = value;
  }
  const parsed = parseListingEdit(current.type, fields);
  if (!parsed.success) return parsed;
  const data = parsed.data;

  // ---- Status and "featured": admins only. A seller's request can't set them, whatever it sends.
  let admin: AdminListingInput | null = null;
  if (own.isAdmin && formData.has("status")) {
    const adminParsed = adminListingSchema.safeParse({
      status: formData.get("status"),
      isFeatured: formData.get("isFeatured") === "true",
    });
    if (!adminParsed.success) return { success: false, error: "סטטוס לא תקין", fieldErrors: { status: "סטטוס לא תקין" } };
    admin = adminParsed.data;
    // A listing awaiting approval is approved with the buttons on its page, which also
    // handle the verified badge and notify the seller and saved searches
    if (current.status === "PENDING" && admin.status !== "PENDING") {
      return { success: false, error: "מודעה שממתינה לאישור מאשרים או דוחים בכפתורים בראש העמוד", fieldErrors: { status: "יש לאשר או לדחות בכפתורים בראש העמוד" } };
    }
    if (current.status !== "PENDING" && admin.status === "PENDING") {
      return { success: false, error: "סטטוס לא תקין", fieldErrors: { status: "סטטוס לא תקין" } };
    }
  }

  // ---- Photos, in their new order (the first is the main photo)
  let entries: PhotoEntry[];
  try {
    entries = JSON.parse(String(formData.get("photos") ?? "[]"));
  } catch {
    return { success: false, error: "נתונים לא תקינים" };
  }
  if (!Array.isArray(entries) || entries.length > MAX_PHOTOS) {
    return { success: false, error: `ניתן לשמור עד ${MAX_PHOTOS} תמונות` };
  }
  const currentUrls = [current.mainImageUrl, ...current.images.map((i) => i.url)].filter((u): u is string => !!u);
  const files = (formData.getAll("newPhotos") as File[]).filter((f) => f.size > 0);
  // A URL must be one of the listing's own photos, or a new upload to our own store
  // (production uploads go from the browser straight to Blob) — never an arbitrary link
  for (const entry of entries) {
    const ok =
      entry && typeof entry === "object" &&
      ("url" in entry
        ? typeof entry.url === "string" && (currentUrls.includes(entry.url) || isOwnBlobImageUrl(entry.url))
        : Number.isInteger(entry.file) && entry.file >= 0 && entry.file < files.length);
    if (!ok) return { success: false, error: "העלאת התמונות נכשלה, נסו שוב" };
  }
  // A new upload has a fresh random name; one already used by any listing isn't this
  // seller's upload (deleting this listing later would delete that photo's file too)
  const newUrls = entries.flatMap((e) => ("url" in e && !currentUrls.includes(e.url) ? [e.url] : []));
  if (newUrls.length > 0) {
    const [inGallery, asMain] = await Promise.all([
      prisma.businessImage.count({ where: { url: { in: newUrls } } }),
      prisma.business.count({ where: { mainImageUrl: { in: newUrls } } }),
    ]);
    if (inGallery + asMain > 0) return { success: false, error: "העלאת התמונות נכשלה, נסו שוב" };
  }
  const savedFiles = await saveImages(files);
  const photoUrls = entries.map((e) => ("url" in e ? e.url : savedFiles[e.file]));
  const [mainImageUrl = null, ...galleryUrls] = photoUrls;

  // ---- Contact details: "custom" when they differ from the seller's account
  const useCustomContact =
    data.contactName !== current.seller.fullName.trim() ||
    data.contactEmail.toLowerCase() !== current.seller.email.toLowerCase() ||
    data.contactPhone !== (current.seller.phone ?? "");

  const isRent = current.type === "RENT";
  const financials = {
    revenueRange: data.revenueRange ?? null,
    annualRevenue: data.annualRevenue ?? null,
    ownerMonthlyProfit: data.ownerMonthlyProfit ?? null,
    monthlyRent: data.monthlyRent ?? null,
    otherMonthlyCosts: data.otherMonthlyCosts ?? null,
    trend: data.trend ?? null,
    financialsVisibility: data.financialsVisibility,
    businessAgeYears: data.businessAgeYears ?? null,
    employeeCount: data.employeeCount ?? null,
  };
  // A rejected listing its seller fixed goes back to the admin; an admin sets the status directly
  const resubmitted = current.status === "REJECTED" && !own.isAdmin;
  const adminData = admin
    ? {
        status: admin.status,
        isFeatured: admin.isFeatured,
        // Keeps its place when it was already featured; newly featured goes first
        featuredAt: admin.isFeatured ? (current.featuredAt ?? new Date()) : null,
        soldAt: admin.status === "SOLD" ? (current.soldAt ?? new Date()) : null,
      }
    : {};

  // One update with nested writes, so the listing, its photos and financials are saved together or not at all
  const updated = await prisma.business.update({
    where: { id: businessId },
    data: {
      title: data.title,
      categoryId: data.categoryId,
      cityId: data.cityId,
      address: data.address ?? null,
      addressPrivate: data.addressPrivate,
      price: data.priceHidden ? null : data.price,
      reasonForSale: isRent ? null : data.reasonForSale ?? null,
      description: data.description,
      mainImageUrl,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      useCustomContact,
      ...(resubmitted ? { status: "PENDING" as const } : {}),
      ...adminData,
      images: { deleteMany: {}, create: galleryUrls.map((url, order) => ({ url, order })) },
      ...(isRent ? {} : { financials: { upsert: { create: financials, update: financials } } }),
      ...(current.type === "PARTNERSHIP" && data.partnerType
        ? { partnershipDetails: { upsert: { create: { partnerType: data.partnerType }, update: { partnerType: data.partnerType } } } }
        : {}),
    },
    select: { listingNumber: true, category: { select: { name: true, slug: true } }, city: { select: { name: true } } },
  });

  // Photos taken out of the listing: their files go too (after the database, so nothing is lost if it failed)
  await deleteImages(currentUrls.filter((url) => !photoUrls.includes(url)));

  // ---- Tell the admin what a seller changed on a listing the public can see, or one sent back for approval
  if (!own.isAdmin && (current.status === "PUBLISHED" || current.status === "SOLD" || resubmitted)) {
    const old = current.financials;
    const amount = (n: number | null | undefined) => (n == null ? "" : `${formatNumber(n)} ₪`);
    const text = (s: string | null | undefined) => (s ?? "").trim();
    const short = (s: string) => (s.length > 300 ? `${s.slice(0, 300)}…` : s);
    const visibility = (v: string | null | undefined) => VISIBILITY_OPTIONS.find((o) => o.value === v)?.label ?? "";
    const candidates: ListingChange[] = [
      { label: "כותרת", before: current.title, after: data.title },
      { label: "קטגוריה", before: current.category.name, after: updated.category.name },
      { label: "עיר", before: current.city.name, after: updated.city.name },
      { label: "כתובת", before: text(current.address), after: text(data.address) },
      { label: "הצגת הכתובת", before: current.addressPrivate ? "רק לצוות" : "לכולם", after: data.addressPrivate ? "רק לצוות" : "לכולם" },
      { label: isRent ? "שכירות חודשית" : "מחיר מבוקש", before: formatPrice(current.price), after: formatPrice(data.priceHidden ? null : data.price) },
      { label: "סיבת המכירה", before: short(text(current.reasonForSale)), after: short(text(isRent ? null : data.reasonForSale)) },
      { label: "תיאור", before: short(current.description), after: short(data.description) },
      { label: "תמונות", before: currentUrls.join(" "), after: photoUrls.join(" ") },
      { label: "שם איש קשר", before: text(current.contactName), after: data.contactName },
      { label: "אימייל איש קשר", before: text(current.contactEmail), after: data.contactEmail },
      { label: "טלפון איש קשר", before: text(current.contactPhone), after: data.contactPhone },
      ...(current.type === "PARTNERSHIP"
        ? [{
            label: "סוג שותף",
            before: PARTNER_TYPE_LABELS[current.partnershipDetails?.partnerType ?? ""] ?? "",
            after: PARTNER_TYPE_LABELS[data.partnerType ?? ""] ?? "",
          }]
        : []),
      ...(isRent
        ? []
        : [
            { label: "טווח מחזור", before: old?.revenueRange ? REVENUE_RANGE_LABELS[old.revenueRange] : "", after: data.revenueRange ? REVENUE_RANGE_LABELS[data.revenueRange] : "" },
            { label: "מחזור שנתי", before: amount(old?.annualRevenue), after: amount(data.annualRevenue) },
            { label: "רווח חודשי לבעלים", before: amount(old?.ownerMonthlyProfit), after: amount(data.ownerMonthlyProfit) },
            { label: "שכירות חודשית", before: amount(old?.monthlyRent), after: amount(data.monthlyRent) },
            { label: "עלויות תפעול חודשיות", before: amount(old?.otherMonthlyCosts), after: amount(data.otherMonthlyCosts) },
            { label: "מגמה", before: old?.trend ? TREND_LABELS[old.trend] : "", after: data.trend ? TREND_LABELS[data.trend] : "" },
            { label: "הצגת הנתונים", before: visibility(old?.financialsVisibility), after: visibility(data.financialsVisibility) },
            { label: "ותק (שנים)", before: String(old?.businessAgeYears ?? ""), after: String(data.businessAgeYears ?? "") },
            { label: "מספר עובדים", before: String(old?.employeeCount ?? ""), after: String(data.employeeCount ?? "") },
          ]),
    ];
    const changes = candidates
      .filter((c) => c.before !== c.after)
      // The photo list itself isn't readable in an email: say how many before and after
      .map((c) =>
        c.label === "תמונות"
          ? { ...c, before: `${currentUrls.length} תמונות`, after: `${photoUrls.length} תמונות (עודכנו)` }
          : c
      );

    if (changes.length > 0 || resubmitted) {
      after(async () => {
        const admin = adminEmail();
        if (!admin) return;
        const { subject, html } = adminListingEditedEmail({
          id: businessId,
          listingNumber: updated.listingNumber,
          category: updated.category,
          city: updated.city,
          title: data.title,
          resubmitted,
          seller: current.seller,
          changes,
        });
        await sendEmail(admin, subject, html, { replyTo: current.seller.email });
      });
    }
  }

  refreshListingPages(businessId);
  return { success: true };
}

/** "סמנו כנמכר" (it moves to "נמכרו לאחרונה" on the home page) and back. */
export async function setBusinessSold(businessId: string, sold: boolean): Promise<MyBusinessResult> {
  const own = await findOwnListing(businessId);
  if (!own) return { success: false, error: "המודעה לא נמצאה" };
  if (sold && own.status !== "PUBLISHED") {
    return { success: false, error: "אפשר לסמן כנמכר רק מודעה שמפורסמת באתר" };
  }
  if (!sold && own.status !== "SOLD") return { success: false, error: "המודעה לא מסומנת כנמכרה" };

  await prisma.business.update({
    where: { id: businessId },
    data: sold ? { status: "SOLD", soldAt: new Date() } : { status: "PUBLISHED", soldAt: null },
    select: { id: true },
  });
  // shortcut: billing isn't stored yet (mock payments, no subscription table), so "sold" stops nothing
  // here; with a real provider, cancel the listing's recurring charge at this point (and decide
  // whether "החזרה למכירה" restarts it)
  refreshListingPages(businessId);
  return { success: true };
}

/** Deletes the listing with its photos and verification documents. */
export async function deleteBusiness(businessId: string): Promise<MyBusinessResult> {
  const own = await findOwnListing(businessId);
  if (!own) return { success: false, error: "המודעה לא נמצאה" };

  const files = await prisma.business.findUniqueOrThrow({
    where: { id: businessId },
    select: {
      ...INDEXNOW_LISTING_SELECT,
      mainImageUrl: true,
      images: { select: { url: true } },
      verificationDocuments: { select: { fileUrl: true } },
    },
  });
  // Photos, financials, documents, favorites and views cascade; inquiries keep their history without the listing
  await prisma.business.delete({ where: { id: businessId }, select: { id: true } });

  // Files last: if the database step failed, nothing has been lost
  await Promise.all([
    deleteImages([files.mainImageUrl, ...files.images.map((i) => i.url)].filter((u): u is string => !!u)),
    deleteVerificationDocuments(files.verificationDocuments.map((d) => d.fileUrl)),
  ]);
  refreshListingPages(businessId, files);
  return { success: true };
}
