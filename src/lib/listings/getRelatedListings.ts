import { prisma } from "@/lib/prisma";
import { CARD_SELECT } from "@/lib/queries";
import { REGIONS } from "@/lib/regions";
import type { ListingPrice } from "@/lib/format";
import type { BusinessType } from "@/generated/prisma/enums";
import { RELATED_MAX, RELATED_MIN, rankRelatedListings } from "@/lib/listings/rankRelatedListings";

const RELATED_SELECT = {
  ...CARD_SELECT,
  categoryId: true,
  cityId: true,
  isFeatured: true,
  createdAt: true,
} as const;

// Per query; the pools together are ranked in code
const POOL_SIZE = 50;

type CurrentListing = {
  id: string;
  type: BusinessType;
  categoryId: string;
  cityId: string;
  city: { name: string };
  price: ListingPrice;
};

/** Names of every city in the same region as `cityName` (itself included), or [] when it has no region. */
function regionCityNames(cityName: string): readonly string[] {
  return REGIONS.find((r) => (r.cities as readonly string[]).includes(cityName))?.cities ?? [];
}

/**
 * "עסקים נוספים שעשויים לעניין אותך": up to 8 published listings of the same deal type,
 * never the current one, ranked by rankRelatedListings. Returns [] when fewer than 2 match,
 * so the section can hide itself. Three capped queries, run in parallel.
 */
export async function getRelatedListings(current: CurrentListing) {
  const regionCities = regionCityNames(current.city.name);
  const base = { status: "PUBLISHED" as const, type: current.type, NOT: { id: current.id } };
  const price = current.price == null ? null : Number(current.price);
  const order = [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }];

  const [sameCategory, similarPrice, newest] = await Promise.all([
    // Tiers 1–3
    prisma.business.findMany({
      where: { ...base, categoryId: current.categoryId },
      select: RELATED_SELECT,
      orderBy: order,
      take: POOL_SIZE,
    }),
    // Tier 4: skipped when the current listing has no price
    price == null
      ? []
      : prisma.business.findMany({
          where: {
            ...base,
            price: { gte: price * 0.5, lte: price * 1.5 },
            OR: [{ cityId: current.cityId }, { city: { name: { in: [...regionCities] } } }],
          },
          select: RELATED_SELECT,
          orderBy: order,
          take: POOL_SIZE,
        }),
    // Tier 5 fallback
    prisma.business.findMany({
      where: base,
      select: RELATED_SELECT,
      orderBy: { createdAt: "desc" },
      take: RELATED_MAX,
    }),
  ]);

  const ranked = rankRelatedListings([...sameCategory, ...similarPrice, ...newest], {
    current,
    regionCities: new Set(regionCities),
  });
  return ranked.length >= RELATED_MIN ? ranked : [];
}
