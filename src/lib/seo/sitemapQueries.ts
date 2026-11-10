import { prisma } from "@/lib/prisma";

/** When a public listing last changed: the home page's real "last modified" date. */
export async function getLastListingUpdate() {
  const { _max } = await prisma.business.aggregate({ where: { status: { in: ["PUBLISHED", "SOLD"] } }, _max: { updatedAt: true } });
  return _max.updatedAt;
}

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
      type: true,
      updatedAt: true,
      listingNumber: true, category: { select: { slug: true, group: { select: { slug: true } } } },
      city: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}
