import { prisma } from "@/lib/prisma";

/**
 * Every listing with a public page (live and sold), with what its canonical URL, lastModified
 * and the category / city pages need. The browse pages are derived from the live ones.
 */
export function getSitemapListings() {
  return prisma.business.findMany({
    where: { status: { in: ["PUBLISHED", "SOLD"] } },
    select: {
      id: true,
      status: true,
      updatedAt: true,
      category: { select: { slug: true, group: { select: { slug: true } } } },
      city: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}
