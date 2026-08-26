import { prisma } from "@/lib/prisma";

const CARD_INCLUDE = {
  category: { select: { name: true } },
  city: { select: { name: true } },
} as const;

export async function getFeaturedBusinesses(limit = 6) {
  return prisma.business.findMany({
    where: { status: "PUBLISHED", isFeatured: true },
    include: CARD_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getRecentBusinesses(limit = 8) {
  return prisma.business.findMany({
    where: { status: "PUBLISHED" },
    include: CARD_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getRecentlySoldBusinesses(limit = 4) {
  return prisma.business.findMany({
    where: { status: "SOLD" },
    include: CARD_INCLUDE,
    orderBy: { soldAt: "desc" },
    take: limit,
  });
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

  return prisma.business.findMany({
    where: {
      status: "PUBLISHED",
      cityId: filters.cityId || undefined,
      categoryId: filters.categoryId || undefined,
      type: filters.type || undefined,
      category: filters.groupId ? { groupId: filters.groupId } : undefined,
      price: {
        gte: filters.minPrice,
        lte: filters.maxPrice,
      },
    },
    include: CARD_INCLUDE,
    orderBy,
  });
}

export async function getPendingBusinesses() {
  return prisma.business.findMany({
    where: { status: "PENDING" },
    include: { ...CARD_INCLUDE, seller: { select: { fullName: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function getBusinessById(id: string) {
  return prisma.business.findUnique({
    where: { id },
    include: {
      category: { include: { group: true } },
      city: true,
      images: { orderBy: { order: "asc" } },
      financials: true,
      partnershipDetails: true,
      seller: { select: { id: true, fullName: true } },
    },
  });
}

export async function getUserSavedSearches(userId: string) {
  return prisma.savedSearch.findMany({
    where: { userId },
    include: { city: true, category: true, group: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function incrementBusinessViewCount(id: string) {
  await prisma.business.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });
}
