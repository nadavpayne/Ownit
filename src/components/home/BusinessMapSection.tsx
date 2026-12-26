import { BusinessMap } from "@/components/home/BusinessMap";
import { GOOGLE_MAPS_API_KEY } from "@/lib/googleMaps";
import { getMapListings } from "@/lib/mapListings";

/** The home page's map of all listings (except digital ones). Not shown until the Google Maps key is set. */
export async function BusinessMapSection() {
  if (!GOOGLE_MAPS_API_KEY) return null;
  const listings = await getMapListings();
  if (listings.length === 0) return null;
  return <BusinessMap listings={listings} />;
}
