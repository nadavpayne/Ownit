import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export const USER_ROLES = ["BUYER", "SELLER", "ADMIN"] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRoleValue, string> = {
  BUYER: "קונה",
  SELLER: "מוכר",
  ADMIN: "מנהל",
};

export const USER_ROLE_COLORS: Record<UserRoleValue, string> = {
  BUYER: "bg-sky-50 text-sky-700",
  SELLER: "bg-emerald-50 text-emerald-700",
  ADMIN: "bg-slate-800 text-white",
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type UserFilters = { role: string; q: string };

// Enough of a listing to link to it
const listingLinkSelect = {
  id: true,
  title: true,
  listingNumber: true, category: { select: { slug: true } },
  city: { select: { name: true } },
} as const;

function whereFor({ role, q }: UserFilters): Prisma.UserWhereInput {
  const digits = q.replace(/\D/g, "");
  return {
    ...(USER_ROLES.includes(role as UserRoleValue) ? { role: role as UserRoleValue } : {}),
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
          ],
        }
      : {}),
  };
}

/**
 * Every account with what it signed up as (buyer/seller) and what it has
 * actually done on the site, newest first. Admin only — includes contact details.
 */
export async function getUsers(filters: UserFilters) {
  const users = await prisma.user.findMany({
    where: whereFor(filters),
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      emailVerifiedAt: true,
      trafficReferrer: true,
      utmSource: true,
      utmCampaign: true,
      businesses: { select: { status: true, ...listingLinkSelect }, orderBy: { createdAt: "desc" } },
      favorites: { select: { business: { select: listingLinkSelect } }, orderBy: { createdAt: "desc" } },
      _count: { select: { leads: true, savedSearches: true } },
    },
  });

  return users.map(({ businesses, favorites, _count, ...user }) => ({
    ...user,
    listings: {
      total: businesses.length,
      published: businesses.filter((b) => b.status === "PUBLISHED").length,
      pending: businesses.filter((b) => b.status === "PENDING").length,
      items: businesses,
    },
    inquiries: _count.leads,
    savedSearches: _count.savedSearches,
    favorites: favorites.length,
    favoriteListings: favorites.map((f) => f.business),
  }));
}

export type AdminUser = Awaited<ReturnType<typeof getUsers>>[number];

export async function getUserCounts() {
  const weekAgo = new Date(Date.now() - WEEK_MS);
  const [byRole, newThisWeek] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
  ]);
  const count = (role: UserRoleValue) => byRole.find((r) => r.role === role)?._count._all ?? 0;
  return {
    total: byRole.reduce((sum, r) => sum + r._count._all, 0),
    BUYER: count("BUYER"),
    SELLER: count("SELLER"),
    ADMIN: count("ADMIN"),
    newThisWeek,
  };
}
