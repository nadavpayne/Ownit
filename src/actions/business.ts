"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { auth } from "@/lib/auth";
import { adminEmail, sendEmail } from "@/lib/email";
import { adminNewListingEmail } from "@/lib/adminEmails";
import { trafficSourceFromForm } from "@/lib/leadSource";
import { metaIdsFromForm } from "@/lib/metaConversions";
import { prisma } from "@/lib/prisma";
import { saveImage, saveImages } from "@/lib/storage";
import { deleteVerificationDocuments, saveVerificationDocument, verifyUploadedDocument } from "@/lib/privateStorage";
import { isOwnBlobImageUrl } from "@/lib/blobConfig";
import { MAX_VERIFICATION_FILES, verificationFileError } from "@/lib/financials";
import { businessSchema } from "@/lib/validations/business";

export type CreateBusinessResult =
  | { success: true; businessId: string }
  | { success: false; error: string };

/** Empty or missing form values become undefined so optional fields stay unset. */
function stringOrUndefined(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

export async function createBusiness(
  formData: FormData
): Promise<CreateBusinessResult> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "יש להתחבר כדי להעלות עסק" };
  }

  const parsed = businessSchema.safeParse({
    type: formData.get("type"),
    categoryId: formData.get("categoryId"),
    title: formData.get("title"),
    cityId: formData.get("cityId"),
    address: String(formData.get("address") ?? ""),
    addressPrivate: formData.get("addressPrivate") === "true",
    reasonForSale: formData.get("reasonForSale") || undefined,
    price: formData.get("price"),
    priceHidden: formData.get("priceHidden") === "true",
    ownerSupport: { true: true, false: false }[String(formData.get("ownerSupport"))],
    description: formData.get("description"),
    partnerType: formData.get("partnerType") || undefined,
    contactName: String(formData.get("contactName") ?? ""),
    contactEmail: String(formData.get("contactEmail") ?? ""),
    contactPhone: String(formData.get("contactPhone") ?? ""),
    useCustomContact: formData.get("useCustomContact") === "true",
    businessAgeYears: stringOrUndefined(formData.get("businessAgeYears")),
    employeeCount: stringOrUndefined(formData.get("employeeCount")),
    revenueRange: formData.get("revenueRange") || undefined,
    annualRevenue: stringOrUndefined(formData.get("annualRevenue")),
    ownerMonthlyProfit: stringOrUndefined(formData.get("ownerMonthlyProfit")),
    monthlyRent: stringOrUndefined(formData.get("monthlyRent")),
    otherMonthlyCosts: stringOrUndefined(formData.get("otherMonthlyCosts")),
    trend: stringOrUndefined(formData.get("trend")),
    financialsVisibility: stringOrUndefined(formData.get("financialsVisibility")),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }

  const data = parsed.data;

  // Files arrive one of two ways: already uploaded by the browser straight to
  // Blob (production — Vercel caps request bodies at 4.5MB), as URLs/keys; or
  // as the files themselves (local development).
  const direct = formData.get("directUpload") === "true";

  // Verification documents: re-check everything the wizard checked, since the
  // action can be called directly — including each file's real content, not
  // just its name.
  const savedDocuments: { fileUrl: string; fileName: string }[] = [];
  if (direct) {
    let uploaded: { key: string; name: string }[];
    try {
      uploaded = JSON.parse(String(formData.get("uploadedDocuments") ?? "[]"));
    } catch {
      return { success: false, error: "נתונים לא תקינים" };
    }
    if (!Array.isArray(uploaded) || uploaded.length > MAX_VERIFICATION_FILES) {
      return { success: false, error: `ניתן לצרף עד ${MAX_VERIFICATION_FILES} מסמכים` };
    }
    for (const { key, name } of uploaded) {
      if (typeof key !== "string" || typeof name !== "string" || !(await verifyUploadedDocument(key))) {
        await deleteVerificationDocuments([...savedDocuments.map((d) => d.fileUrl), ...uploaded.map((d) => d.key)]);
        return { success: false, error: `${String(name)}: הקובץ אינו PDF, JPG או PNG תקין` };
      }
      savedDocuments.push({ fileUrl: key, fileName: name.slice(0, 200) });
    }
  } else {
    const documentFiles = (formData.getAll("verificationDocuments") as File[]).filter((f) => f.size > 0);
    if (documentFiles.length > MAX_VERIFICATION_FILES) {
      return { success: false, error: `ניתן לצרף עד ${MAX_VERIFICATION_FILES} מסמכים` };
    }
    for (const file of documentFiles) {
      const error = verificationFileError(file);
      if (error) return { success: false, error };
    }
    for (const file of documentFiles) {
      const fileUrl = await saveVerificationDocument(file);
      if (!fileUrl) {
        await deleteVerificationDocuments(savedDocuments.map((d) => d.fileUrl));
        return { success: false, error: `${file.name}: הקובץ אינו PDF, JPG או PNG תקין` };
      }
      savedDocuments.push({ fileUrl, fileName: file.name.slice(0, 200) });
    }
  }

  let mainImageUrl: string | undefined;
  let galleryUrls: string[];
  if (direct) {
    // Only accept photos from our own public store, so a listing can't point at arbitrary URLs
    mainImageUrl = stringOrUndefined(formData.get("mainImageUrl"));
    galleryUrls = formData.getAll("galleryImageUrls").map(String);
    if ([mainImageUrl, ...galleryUrls].some((url) => url !== undefined && !isOwnBlobImageUrl(url))) {
      await deleteVerificationDocuments(savedDocuments.map((d) => d.fileUrl));
      return { success: false, error: "העלאת התמונות נכשלה, נסו שוב" };
    }
  } else {
    const mainImageFile = formData.get("mainImage") as File | null;
    const galleryFiles = formData.getAll("galleryImages") as File[];
    mainImageUrl = mainImageFile && mainImageFile.size > 0 ? await saveImage(mainImageFile) : undefined;
    galleryUrls = await saveImages(galleryFiles.filter((f) => f.size > 0));
  }

  const business = await prisma.business.create({
    data: {
      // Every new listing waits for its package to be paid (startCheckout sets the plan), so calling
      // this action directly can't produce a listing that may be approved for free
      billingStatus: "pending",
      title: data.title,
      type: data.type,
      categoryId: data.categoryId,
      cityId: data.cityId,
      address: data.address,
      addressPrivate: data.addressPrivate,
      price: data.priceHidden ? null : data.price,
      reasonForSale: data.reasonForSale,
      ownerSupport: data.type === "SALE" ? data.ownerSupport : null,
      description: data.description,
      mainImageUrl,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      useCustomContact: data.useCustomContact,
      sellerId: session.user.id,
      // Where the seller came from (Google, Instagram, a campaign…), shown to the admin
      ...trafficSourceFromForm(formData),
      // Meta's browser ids, sent only with cookie consent: match the Purchase when the package is paid
      ...metaIdsFromForm(formData),
      images: galleryUrls.length
        ? { create: galleryUrls.map((url, order) => ({ url, order })) }
        : undefined,
      partnershipDetails:
        data.type === "PARTNERSHIP" && data.partnerType
          ? { create: { partnerType: data.partnerType } }
          : undefined,
      // The revenue range is required, so every new listing gets a financials row,
      // except rentals, which skip the financials step
      financials: data.type === "RENT" ? undefined : {
        create: {
          revenueRange: data.revenueRange,
          annualRevenue: data.annualRevenue,
          ownerMonthlyProfit: data.ownerMonthlyProfit,
          monthlyRent: data.monthlyRent,
          otherMonthlyCosts: data.otherMonthlyCosts,
          trend: data.trend,
          financialsVisibility: data.financialsVisibility,
          businessAgeYears: data.businessAgeYears,
          employeeCount: data.employeeCount,
        },
      },
      verificationStatus: savedDocuments.length > 0 ? "PENDING" : "NONE",
      verificationDocuments: savedDocuments.length ? { create: savedDocuments } : undefined,
    },
    select: {
      id: true,
      listingNumber: true,
      title: true,
      type: true,
      price: true,
      category: { select: { name: true, slug: true } },
      city: { select: { name: true } },
      seller: { select: { fullName: true, email: true, phone: true } },
      trafficReferrer: true,
      utmSource: true,
      utmCampaign: true,
    },
  }).catch(async (error: unknown) => {
    // Don't leave orphaned private files behind if the listing wasn't created
    await deleteVerificationDocuments(savedDocuments.map((d) => d.fileUrl));
    throw error;
  });

  // Tell the admin there's a listing to approve, after the response so the seller doesn't wait
  after(async () => {
    const admin = adminEmail();
    if (!admin) return;
    const { subject, html } = adminNewListingEmail({ ...business, documentCount: savedDocuments.length });
    await sendEmail(admin, subject, html, { replyTo: business.seller.email });
  });

  return { success: true, businessId: business.id };
}

export async function createBusinessAndRedirect(formData: FormData) {
  const result = await createBusiness(formData);
  if (result.success) {
    redirect(`/businesses/${result.businessId}?created=1`);
  }
}
