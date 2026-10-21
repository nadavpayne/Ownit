import { prisma } from "@/lib/prisma";
import type { EditValues } from "@/components/business/EditBusinessForm";

/**
 * Everything the edit form needs about a listing, including the private contact
 * details. Callers must check that the viewer owns the listing or is an admin.
 */
export async function getListingForEdit(id: string) {
  const business = await prisma.business.findUnique({
    where: { id },
    select: {
      id: true,
      sellerId: true,
      type: true,
      status: true,
      isFeatured: true,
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
      images: { select: { url: true }, orderBy: { order: "asc" } },
      financials: true,
      partnershipDetails: { select: { partnerType: true } },
      seller: { select: { fullName: true, email: true, phone: true } },
    },
  });
  if (!business) return null;

  const f = business.financials;
  const digits = (n: number | null | undefined) => (n == null ? "" : String(n));
  const values: EditValues = {
    title: business.title,
    categoryId: business.categoryId,
    cityId: business.cityId,
    address: business.address ?? "",
    addressPrivate: business.addressPrivate ? "true" : "",
    price: business.price == null ? "" : business.price.toFixed(0),
    priceHidden: business.price == null ? "true" : "",
    reasonForSale: business.reasonForSale ?? "",
    description: business.description,
    // Listings from before contact details were stored fall back to the account's
    contactName: business.contactName ?? business.seller.fullName,
    contactEmail: business.contactEmail ?? business.seller.email,
    contactPhone: business.contactPhone ?? business.seller.phone ?? "",
    partnerType: business.partnershipDetails?.partnerType ?? "",
    businessAgeYears: digits(f?.businessAgeYears),
    employeeCount: digits(f?.employeeCount),
    revenueRange: f?.revenueRange ?? "",
    annualRevenue: digits(f?.annualRevenue),
    ownerMonthlyProfit: digits(f?.ownerMonthlyProfit),
    monthlyRent: digits(f?.monthlyRent),
    otherMonthlyCosts: digits(f?.otherMonthlyCosts),
    trend: f?.trend ?? "",
    financialsVisibility: f?.financialsVisibility ?? "RANGE",
  };

  return {
    id: business.id,
    sellerId: business.sellerId,
    type: business.type,
    status: business.status,
    isFeatured: business.isFeatured,
    photos: [business.mainImageUrl, ...business.images.map((i) => i.url)].filter((u): u is string => !!u),
    values,
  };
}
