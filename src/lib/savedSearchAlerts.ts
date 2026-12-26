import { prisma } from "@/lib/prisma";
import { listingMatchesDream } from "@/lib/dreamMatch";
import { toDreamCriteria } from "@/lib/dreamQueries";
import { sendEmail } from "@/lib/email";
import { formatPrice, type ListingPrice } from "@/lib/format";
import { getListingPath } from "@/lib/seo/slugs";

type PublishedBusiness = {
  listingNumber: number;
  id: string;
  title: string;
  price: ListingPrice;
  cityId: string;
  categoryId: string;
  type: string;
  category: { groupId: string; slug: string };
  city: { name: string };
};

/**
 * Emails everyone whose saved search fits the listing: when it is published, and `again` on the later days
 * its package includes (lib/planSchedule). A repeat skips buyers who already inquired about it.
 */
export async function notifyMatchingSavedSearches(business: PublishedBusiness, { again = false } = {}) {
  const listing = {
    cityId: business.cityId,
    categoryId: business.categoryId,
    groupId: business.category.groupId,
    type: business.type,
    price: business.price == null ? null : Number(business.price),
  };
  // shortcut: filters every saved search in memory (one rule with /admin/dream, lib/dreamMatch); move to a query at thousands of searches
  const searches = await prisma.savedSearch.findMany({
    include: { user: { select: { email: true } }, group: { select: { slug: true } } },
  });
  const inquired = again
    ? new Set((await prisma.lead.findMany({ where: { listingId: business.id }, select: { email: true } })).map((l) => l.email.toLowerCase()))
    : new Set<string>();
  const matches = searches.filter(
    (s) => listingMatchesDream(toDreamCriteria(s), listing) && !inquired.has(s.user.email.toLowerCase())
  );

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ownit-il.com";

  await Promise.all(
    matches.map(async (match) => {
      await sendEmail(
        match.user.email,
        again ? "עסק שעדיין למכירה ותואם לחיפוש השמור שלך ב-Ownit" : "עסק חדש שתואם לחיפוש השמור שלך ב-Ownit",
        `<p>שלום,</p>
         <p>${again ? "העסק הזה עדיין למכירה, והוא תואם לאחד מהחיפושים השמורים שלך:" : "התפרסם עסק חדש שתואם לאחד מהחיפושים השמורים שלך:"}</p>
         <p><strong>${business.title}</strong> — ${formatPrice(business.price)}</p>
         <p><a href="${siteUrl}${getListingPath(business)}">לצפייה בעסק</a></p>`
      );
      await prisma.savedSearch.update({
        where: { id: match.id },
        data: { lastNotifiedAt: new Date(), sentListingIds: [...new Set([...match.sentListingIds, business.id])] },
      });
    })
  );

  return matches.length;
}
