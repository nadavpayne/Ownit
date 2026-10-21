import { prisma } from "@/lib/prisma";

/** Every listing with a public page (live and sold), with what its canonical URL and lastModified need. */
export function getSitemapListings() {
  return prisma.business.findMany({
    where: { status: { in: ["PUBLISHED", "SOLD"] } },
    select: { id: true, status: true, updatedAt: true, category: { select: { slug: true } }, city: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

/** Category groups with at least one live listing (their /businesses results page isn't empty). */
export function getSitemapCategoryGroups() {
  return prisma.categoryGroup.findMany({
    where: { categories: { some: { businesses: { some: { status: "PUBLISHED" } } } } },
    select: { id: true },
  });
}
