import { cityCenter } from "@/lib/cityCoordinates";
import { formatPrice } from "@/lib/format";
import { geocodeAddress } from "@/lib/geocodeAddress";
import { shortPrice, type MapListing } from "@/lib/mapMarkers";
import { prisma } from "@/lib/prisma";
import { getListingPath } from "@/lib/seo/slugs";
import { DIGITAL_GROUP_SLUG } from "@/lib/validations/business";

/**
 * Published listings for the home page's map, without the digital ones (they have no place on it).
 * An address the seller hid never leaves this function: that listing only carries its city.
 */
export async function getMapListings(): Promise<MapListing[]> {
  const rows = await prisma.business.findMany({
    where: { status: "PUBLISHED", category: { group: { slug: { not: DIGITAL_GROUP_SLUG } } } },
    select: {
      id: true,
      listingNumber: true,
      title: true,
      price: true,
      mainImageUrl: true,
      address: true,
      addressPrivate: true,
      category: { select: { name: true, slug: true, group: { select: { name: true } } } },
      city: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const listings = await Promise.all(
    rows.map(async (row): Promise<MapListing | null> => {
      const center = cityCenter(row.city.name);
      if (!center) {
        console.error(`[map] no coordinates for ${row.city.name} (lib/cityCoordinates)`);
        return null;
      }
      const address = row.addressPrivate ? null : row.address?.trim();
      const found = address ? await geocodeAddress(address, row.city.name) : null;
      return {
        id: row.id,
        path: getListingPath(row),
        title: row.title,
        category: row.category.name,
        group: row.category.group.name,
        city: row.city.name,
        price: formatPrice(row.price),
        priceShort: shortPrice(row.price == null ? null : Number(row.price)),
        image: row.mainImageUrl,
        center,
        exact: address && found ? { ...found, address } : null,
      };
    })
  );
  return listings.filter((l) => l !== null);
}
