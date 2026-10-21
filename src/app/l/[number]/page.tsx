import { notFound, permanentRedirect } from "next/navigation";
import { getListingPathByNumber } from "@/lib/queries";

// Short link by listing number, e.g. ownit-il.com/l/1042 → the listing page.
// Visibility (pending / rejected) is still enforced by the listing page itself.
export default async function ShortListingLink({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const path = /^\d{1,9}$/.test(number) ? await getListingPathByNumber(Number(number)) : null;
  if (!path) notFound();
  permanentRedirect(path);
}
