import { prisma } from "@/lib/prisma";
import { getListingPath } from "@/lib/seo/slugs";

export type Comparable = { id: string; href: string; title: string; city: string; price: number };

export type GroupComparables = {
  count: number;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  samples: Comparable[];
};

const SAMPLES_PER_GROUP = 3;

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Asking prices of active Ownit listings, grouped by main category — the real
 * comparables shown next to the calculator's estimate. Public fields only.
 */
export async function getComparablesByGroup(): Promise<Record<string, GroupComparables>> {
  const rows = await prisma.business.findMany({
    // Monthly rents aren't asking prices, so rentals don't count as comparables;
    // nor do listings that don't disclose their price
    where: { status: "PUBLISHED", type: { not: "RENT" }, price: { not: null } },
    select: {
      id: true,
      title: true,
      price: true,
      city: { select: { name: true } },
      listingNumber: true, category: { select: { groupId: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const byGroup = new Map<string, Comparable[]>();
  for (const row of rows) {
    const list = byGroup.get(row.category.groupId) ?? [];
    list.push({ id: row.id, href: getListingPath(row), title: row.title, city: row.city.name, price: Number(row.price) });
    byGroup.set(row.category.groupId, list);
  }

  const result: Record<string, GroupComparables> = {};
  for (const [groupId, list] of byGroup) {
    const prices = list.map((c) => c.price).sort((a, b) => a - b);
    result[groupId] = {
      count: list.length,
      medianPrice: median(prices),
      minPrice: prices[0],
      maxPrice: prices[prices.length - 1],
      samples: list.slice(0, SAMPLES_PER_GROUP),
    };
  }
  return result;
}
