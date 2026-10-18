import { auth } from "@/lib/auth";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getListingForEdit } from "@/lib/listingEdit";
import { isDirectUploadEnabled } from "@/lib/blobConfig";
import { AdminListingEditor } from "@/components/admin/AdminListingEditor";

/**
 * The listing page's admin edit tools. Loads the full listing (including the
 * private contact details) only after checking the admin role itself.
 */
export async function AdminListingTools({ businessId }: { businessId: string }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return null;

  const [listing, categoryGroups, cities] = await Promise.all([getListingForEdit(businessId), getCategoryGroups(), getCities()]);
  if (!listing) return null;

  return (
    <AdminListingEditor
      admin={{ status: listing.status, isFeatured: listing.isFeatured }}
      form={{
        businessId: listing.id,
        type: listing.type,
        categoryGroups,
        cities,
        directUpload: isDirectUploadEnabled(),
        photos: listing.photos,
        initial: listing.values,
      }}
    />
  );
}
