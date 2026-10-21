import { OG_SIZE, renderListingOgImage } from "@/lib/ogListingCard";

// Site-wide default share image (1200×630): the generic Ownit card.
// Listing pages override it with their own card in businesses/[id]/.
export const alt = "Ownit - קנייה ומכירה של עסקים בישראל";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderListingOgImage(null);
}
