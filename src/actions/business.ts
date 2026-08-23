"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveImage, saveImages } from "@/lib/storage";
import { businessSchema } from "@/lib/validations/business";

export type CreateBusinessResult =
  | { success: true; businessId: string }
  | { success: false; error: string };

function numberOrUndefined(value: FormDataEntryValue | null): number | "" | undefined {
  if (value === null || value === "") return undefined;
  return Number(value);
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
    address: formData.get("address") || undefined,
    reasonForSale: formData.get("reasonForSale") || undefined,
    price: formData.get("price"),
    description: formData.get("description"),
    partnerType: formData.get("partnerType") || undefined,
    annualRevenue: numberOrUndefined(formData.get("annualRevenue")),
    avgMonthlyIncome: numberOrUndefined(formData.get("avgMonthlyIncome")),
    monthlyOperatingCosts: numberOrUndefined(formData.get("monthlyOperatingCosts")),
    hasProfitLossReport: formData.get("hasProfitLossReport") === "true",
    businessAgeYears: numberOrUndefined(formData.get("businessAgeYears")),
    employeeCount: numberOrUndefined(formData.get("employeeCount")),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }

  const data = parsed.data;

  const mainImageFile = formData.get("mainImage") as File | null;
  const galleryFiles = formData.getAll("galleryImages") as File[];

  const mainImageUrl =
    mainImageFile && mainImageFile.size > 0 ? await saveImage(mainImageFile) : undefined;
  const galleryUrls = await saveImages(galleryFiles.filter((f) => f.size > 0));

  const hasFinancials =
    data.annualRevenue !== undefined ||
    data.avgMonthlyIncome !== undefined ||
    data.monthlyOperatingCosts !== undefined ||
    data.hasProfitLossReport !== undefined ||
    data.businessAgeYears !== undefined ||
    data.employeeCount !== undefined;

  const business = await prisma.business.create({
    data: {
      title: data.title,
      type: data.type,
      categoryId: data.categoryId,
      cityId: data.cityId,
      address: data.address,
      price: data.price,
      reasonForSale: data.reasonForSale,
      description: data.description,
      mainImageUrl,
      sellerId: session.user.id,
      images: galleryUrls.length
        ? { create: galleryUrls.map((url, order) => ({ url, order })) }
        : undefined,
      partnershipDetails:
        data.type === "PARTNERSHIP" && data.partnerType
          ? { create: { partnerType: data.partnerType } }
          : undefined,
      financials: hasFinancials
        ? {
            create: {
              annualRevenue: data.annualRevenue || undefined,
              avgMonthlyIncome: data.avgMonthlyIncome || undefined,
              monthlyOperatingCosts: data.monthlyOperatingCosts || undefined,
              hasProfitLossReport: data.hasProfitLossReport,
              businessAgeYears: data.businessAgeYears || undefined,
              employeeCount: data.employeeCount || undefined,
            },
          }
        : undefined,
    },
  });

  return { success: true, businessId: business.id };
}

export async function createBusinessAndRedirect(formData: FormData) {
  const result = await createBusiness(formData);
  if (result.success) {
    redirect(`/businesses/${result.businessId}?created=1`);
  }
}
