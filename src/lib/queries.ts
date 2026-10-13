import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { getRegionCities, type RegionValue } from "@/lib/regions";

// Public queries use explicit `select`s so the private contact fields
// (contactName / contactEmail / contactPhone) can never leak into public pages.
const CARD_SELECT = {
  id: true,
  title: true,
  price: true,
  mainImageUrl: true,
  status: true,
  type: true,
  verificationStatus: true,
  category: { select: { name: true } },
  city: { select: { name: true } },
  // Turnover is only ever shown publicly as a range
  financials: { select: { revenueRange: true } },
} as const;

export async function getFeaturedBusinesses(limit = 6) {
  const rows = await prisma.business.findMany({
    where: { status: "PUBLISHED", isFeatured: true },
    select: CARD_SELECT,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows;
}

export async function getRecentBusinesses(limit = 8) {
  const rows = await prisma.business.findMany({
    where: { status: "PUBLISHED" },
    select: CARD_SELECT,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows;
}

export async function getRecentlySoldBusinesses(limit = 4) {
  const rows = await prisma.business.findMany({
    where: { status: "SOLD" },
    select: CARD_SELECT,
    orderBy: { soldAt: "desc" },
    take: limit,
  });
  return rows;
}

export async function getCategoryGroups() {
  return prisma.categoryGroup.findMany({
    orderBy: { order: "asc" },
    include: { categories: { orderBy: { name: "asc" } } },
  });
}

export async function getCities() {
  return prisma.city.findMany({ orderBy: { name: "asc" } });
}

export type BusinessSearchFilters = {
  region?: RegionValue;
  cityId?: string;
  categoryId?: string;
  groupId?: string;
  type?: "SALE" | "PARTNERSHIP" | "FRANCHISE";
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
};

export async function searchBusinesses(filters: BusinessSearchFilters) {
  const orderBy =
    filters.sort === "price_asc"
      ? { price: "asc" as const }
      : filters.sort === "price_desc"
        ? { price: "desc" as const }
        : { createdAt: "desc" as const };

  const rows = await prisma.business.findMany({
    where: {
      status: "PUBLISHED",
      cityId: filters.cityId || undefined,
      city: filters.region ? { name: { in: [...getRegionCities(filters.region)] } } : undefined,
      categoryId: filters.categoryId || undefined,
      type: filters.type || undefined,
      category: filters.groupId ? { groupId: filters.groupId } : undefined,
      price: {
        gte: filters.minPrice,
        lte: filters.maxPrice,
      },
    },
    select: CARD_SELECT,
    orderBy,
  });
  return rows;
}

const CONTACT_SELECT = {
  contactName: true,
  contactEmail: true,
  contactPhone: true,
  useCustomContact: true,
  seller: { select: { fullName: true, email: true, phone: true } },
} as const;

/**
 * Admin only — includes the private contact details and the verification
 * documents' names (the files themselves are served by the access-checked route).
 */
export async function getPendingBusinesses() {
  const rows = await prisma.business.findMany({
    where: { status: "PENDING" },
    select: {
      ...CARD_SELECT,
      ...CONTACT_SELECT,
      verificationStatus: true,
      verificationDocuments: {
        select: { id: true, fileName: true, uploadedAt: true },
        orderBy: { uploadedAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  return rows;
}

const FINANCIALS_SELECT = {
  revenueRange: true,
  annualRevenue: true,
  ownerMonthlyProfit: true,
  monthlyRent: true,
  otherMonthlyCosts: true,
  trend: true,
  financialsVisibility: true,
  businessAgeYears: true,
  employeeCount: true,
} as const;

type FinancialsRow = Prisma.BusinessFinancialsGetPayload<{ select: typeof FINANCIALS_SELECT }>;

/**
 * What the public may see of a listing's financials. When the seller chose
 * "range only", the exact amounts are dropped here — before anything reaches a
 * page — so they can't leak through rendering or serialization.
 */
function toPublicFinancials(row: FinancialsRow) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped on purpose: turnover is public only as a range
  const { annualRevenue, ownerMonthlyProfit, monthlyRent, otherMonthlyCosts, ...rest } = row;
  if (row.financialsVisibility === "EXACT") {
    return { ...rest, annualRevenue: null, ownerMonthlyProfit, monthlyRent, otherMonthlyCosts };
  }
  return { ...rest, annualRevenue: null, ownerMonthlyProfit: null, monthlyRent: null, otherMonthlyCosts: null };
}

/**
 * Public business page — deliberately excludes the private contact details and
 * the verification documents, and applies the seller's financials visibility.
 */
export async function getBusinessById(id: string) {
  const business = await prisma.business.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      type: true,
      status: true,
      price: true,
      address: true,
      reasonForSale: true,
      description: true,
      mainImageUrl: true,
      sellerId: true,
      categoryId: true,
      category: { select: { name: true } },
      city: { select: { name: true } },
      images: { select: { id: true, url: true }, orderBy: { order: "asc" } },
      financials: { select: FINANCIALS_SELECT },
      partnershipDetails: { select: { partnerType: true } },
    },
  });
  if (!business) return null;
  return { ...business, financials: business.financials ? toPublicFinancials(business.financials) : null };
}

/** Listings created before contact details were stored fall back to the seller's account. */
export function resolveContact(business: {
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  useCustomContact: boolean;
  seller: { fullName: string; email: string; phone: string | null };
}) {
  return {
    name: business.contactName ?? business.seller.fullName,
    email: business.contactEmail ?? business.seller.email,
    phone: business.contactPhone ?? business.seller.phone,
    isCustom: business.useCustomContact,
  };
}

/**
 * Up to `limit` published listings like this one, for the inquiry thank-you
 * state: same category first (closest price first), then other categories
 * within ±50% of the price.
 */
export async function getSimilarBusinesses(business: { id: string; categoryId: string; price: { toString(): string } }, limit = 3) {
  const price = Number(business.price);
  const byCloseness = <T extends { price: { toString(): string } }>(a: T, b: T) =>
    Math.abs(Number(a.price) - price) - Math.abs(Number(b.price) - price);

  const sameCategory = await prisma.business.findMany({
    where: { status: "PUBLISHED", categoryId: business.categoryId, NOT: { id: business.id } },
    select: CARD_SELECT,
    take: 20,
  });
  const picked = sameCategory.sort(byCloseness).slice(0, limit);
  if (picked.length >= limit) return picked;

  const similarPrice = await prisma.business.findMany({
    where: {
      status: "PUBLISHED",
      NOT: [{ id: business.id }, { categoryId: business.categoryId }],
      price: { gte: price * 0.5, lte: price * 1.5 },
    },
    select: CARD_SELECT,
    take: 20,
  });
  return [...picked, ...similarPrice.sort(byCloseness)].slice(0, limit);
}

export async function getUserSavedSearches(userId: string) {
  return prisma.savedSearch.findMany({
    where: { userId },
    include: { city: true, category: true, group: true },
    orderBy: { createdAt: "desc" },
  });
}
