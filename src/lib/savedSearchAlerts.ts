import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { formatPrice, type ListingPrice } from "@/lib/format";

type PublishedBusiness = {
  id: string;
  title: string;
  price: ListingPrice;
  cityId: string;
  categoryId: string;
  type: string;
  category: { groupId: string };
};

export async function notifyMatchingSavedSearches(business: PublishedBusiness) {
  // A listing without a public price only matches searches with no price range
  const price = business.price == null ? null : Number(business.price);
  const priceMatch =
    price == null
      ? [{ minPrice: null }, { maxPrice: null }]
      : [
          { OR: [{ minPrice: null }, { minPrice: { lte: price } }] },
          { OR: [{ maxPrice: null }, { maxPrice: { gte: price } }] },
        ];

  const matches = await prisma.savedSearch.findMany({
    where: {
      AND: [
        { OR: [{ cityId: null }, { cityId: business.cityId }] },
        { OR: [{ categoryId: null }, { categoryId: business.categoryId }] },
        { OR: [{ groupId: null }, { groupId: business.category.groupId }] },
        { OR: [{ type: null }, { type: business.type as "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT" }] },
        ...priceMatch,
      ],
    },
    include: { user: { select: { email: true } } },
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  await Promise.all(
    matches.map(async (match) => {
      await sendEmail(
        match.user.email,
        "עסק חדש שתואם לחיפוש השמור שלך ב-Ownit",
        `<p>שלום,</p>
         <p>התפרסם עסק חדש שתואם לאחד מהחיפושים השמורים שלך:</p>
         <p><strong>${business.title}</strong> — ${formatPrice(business.price)}</p>
         <p><a href="${siteUrl}/businesses/${business.id}">לצפייה בעסק</a></p>`
      );
      await prisma.savedSearch.update({
        where: { id: match.id },
        data: { lastNotifiedAt: new Date() },
      });
    })
  );

  return matches.length;
}
