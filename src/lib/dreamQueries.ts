import { prisma } from "@/lib/prisma";
import { listingMatchesDream, type DreamCriteria } from "@/lib/dreamMatch";
import type { ListingPrice } from "@/lib/format";
import type { ListingPathData } from "@/lib/seo/slugs";

type SearchFields = {
  cityId: string | null;
  categoryId: string | null;
  groupId: string | null;
  group: { slug: string } | null;
  type: string | null;
  minPrice: { toString(): string } | null;
  maxPrice: { toString(): string } | null;
};

/** A saved search row as the matching rule's criteria (Decimal prices become numbers). */
export function toDreamCriteria(s: SearchFields): DreamCriteria {
  return {
    cityId: s.cityId,
    categoryId: s.categoryId,
    groupId: s.groupId,
    groupSlug: s.group?.slug ?? null,
    type: s.type,
    minPrice: s.minPrice == null ? null : Number(s.minPrice),
    maxPrice: s.maxPrice == null ? null : Number(s.maxPrice),
  };
}

export type DreamMatch = ListingPathData & { title: string; price: ListingPrice; sent: boolean };

export type DreamRequest = {
  id: string;
  createdAt: Date;
  lastNotifiedAt: Date | null;
  user: { id: string; fullName: string; email: string; phone: string | null };
  /** What the buyer asked for, in words ("כל הארץ" etc. for fields left empty) */
  city: string | null;
  category: string | null;
  group: string | null;
  type: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  matches: DreamMatch[];
};

/** Every dream business request, newest first, with the live listings that fit it (newest first). */
export async function getDreamRequests(): Promise<DreamRequest[]> {
  const [searches, listings] = await Promise.all([
    prisma.savedSearch.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        city: { select: { name: true } },
        category: { select: { name: true } },
        group: { select: { name: true, slug: true } },
      },
    }),
    prisma.business.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        listingNumber: true,
        title: true,
        price: true,
        type: true,
        cityId: true,
        categoryId: true,
        city: { select: { name: true } },
        category: { select: { slug: true, groupId: true } },
      },
    }),
  ]);

  return searches.map((s) => {
    const criteria = toDreamCriteria(s);
    const matches = listings
      .filter((l) =>
        listingMatchesDream(criteria, {
          cityId: l.cityId,
          categoryId: l.categoryId,
          groupId: l.category.groupId,
          type: l.type,
          price: l.price == null ? null : Number(l.price),
        })
      )
      .map((l) => ({
        id: l.id,
        listingNumber: l.listingNumber,
        title: l.title,
        price: l.price,
        city: l.city,
        category: { slug: l.category.slug },
        sent: s.sentListingIds.includes(l.id),
      }));
    return {
      id: s.id,
      createdAt: s.createdAt,
      lastNotifiedAt: s.lastNotifiedAt,
      user: s.user,
      city: s.city?.name ?? null,
      category: s.category?.name ?? null,
      group: s.group?.name ?? null,
      type: s.type,
      minPrice: criteria.minPrice,
      maxPrice: criteria.maxPrice,
      matches,
    };
  });
}
