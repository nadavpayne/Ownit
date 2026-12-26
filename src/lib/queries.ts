import { BUSINESS_TYPE_LABELS, DIGITAL_GROUP_SLUG, PRE_REVENUE_CATEGORY_SLUG } from "@/lib/validations/business";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { ListingPrice } from "@/lib/format";
import type { IndexListing } from "@/lib/marketIndex";
import type { Prisma } from "@/generated/prisma/client";
import { getRegionCities, type RegionValue } from "@/lib/regions";
import { getListingPath } from "@/lib/seo/slugs";
import { homeCategoryOrder } from "@/lib/homeCategories";
import { typesForGroupSlug } from "@/lib/listingTypeGroups";
import { searchText } from "@/lib/textSearch";
import { activePlanWhere, activeTier, lastBump, SHOWCASE_FAST_ORDER, sortByTier, withShownTier } from "@/lib/listingTiers";

// Public queries use explicit `select`s so the private contact fields
// (contactName / contactEmail / contactPhone) can never leak into public pages.
export const CARD_SELECT = {
  id: true,
  title: true,
  price: true,
  mainImageUrl: true,
  status: true,
  type: true,
  verificationStatus: true,
  listingNumber: true, category: { select: { name: true, slug: true } },
  // The paid package, for the bigger cards and the order of results (lib/listingTiers)
  tier: true,
  billingStatus: true,
  planStartsAt: true,
  planEndsAt: true,
  city: { select: { name: true } },
  // The exact turnover only shows where the seller chose exact numbers (BusinessCard checks).
  // Card rows stay on the server: cards are server components, never props of client ones.
  financials: { select: { revenueRange: true, annualRevenue: true, financialsVisibility: true } },
} as const;

/** How far a listing's price is from `target`; listings without a price come last */
function priceDistance(price: ListingPrice, target: number) {
  return price == null ? Infinity : Math.abs(Number(price) - target);
}

/**
 * "עסקים נבחרים": every running מכירה מהירה package first (last bumped first), then the showcase list in
 * its order, then the ones featured in the admin.
 */
// 6 matches the "6 מקומות בלבד" promise in lib/pricing (מכירה מהירה)
export async function getFeaturedBusinesses(limit = 6) {
  const [fast, featured] = await Promise.all([
    prisma.business.findMany({
      where: { status: "PUBLISHED", OR: [activePlanWhere("fast"), { listingNumber: { in: SHOWCASE_FAST_ORDER } }] },
      select: CARD_SELECT,
    }),
    prisma.business.findMany({
      where: { status: "PUBLISHED", isFeatured: true },
      select: CARD_SELECT,
      orderBy: [{ featuredAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      take: limit,
    }),
  ]);
  const paid = fast.filter((b) => activeTier(b) === "fast").sort((a, b) => lastBump(b) - lastBump(a));
  const showcase = fast
    .filter((b) => activeTier(b) !== "fast")
    .sort((a, b) => SHOWCASE_FAST_ORDER.indexOf(a.listingNumber) - SHOWCASE_FAST_ORDER.indexOf(b.listingNumber));
  const fastRows = [...paid, ...showcase];
  const seen = new Set(fastRows.map((b) => b.id));
  return [...fastRows, ...featured.filter((b) => !seen.has(b.id))].slice(0, limit);
}

/**
 * The home page's "עסקים שנוספו לאחרונה": listings on the מודגש package (399 ₪) always come first,
 * newest first, then the real newest listings fill the rest. Fast-package listings are left to
 * "עסקים נבחרים".
 */
/**
 * Listings the Ownit team added on owners' behalf (inquiries come to the admin): they sit at the bottom of the
 * default order and stay out of "עסקים שנוספו לאחרונה". Set by the owner on 19 Nov 2026.
 */
export const LISTED_BY_OWNIT_FROM = 1071;
export const LISTED_BY_OWNIT_TO = 1118;
const listedByOwnit = (n: number) => n >= LISTED_BY_OWNIT_FROM && n <= LISTED_BY_OWNIT_TO;

/** Moves listings added by the Ownit team to the end, keeping the order within each part (the sort is stable). */
function listedByOwnitLast<T extends { listingNumber: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => Number(listedByOwnit(a.listingNumber)) - Number(listedByOwnit(b.listingNumber)));
}

/** "עסקים שנוספו לאחרונה": the newest published listings, by date only (no paid-tier boost), without the Ownit-added ones. */
export async function getRecentBusinesses(limit = 8) {
  return prisma.business.findMany({
    where: { status: "PUBLISHED", NOT: { listingNumber: { gte: LISTED_BY_OWNIT_FROM, lte: LISTED_BY_OWNIT_TO } } },
    select: CARD_SELECT,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

/**
 * Published listings for the business index (lib/marketIndex). Exact turnover and profit are kept
 * only where the seller chose "מספרים מדויקים": a hidden number must never feed a median it could leak from.
 */
export async function getMarketIndexListings(): Promise<IndexListing[]> {
  const rows = await prisma.business.findMany({
    where: { status: "PUBLISHED" },
    select: {
      price: true,
      type: true,
      category: { select: { slug: true, group: { select: { name: true, slug: true } } } },
      city: { select: { name: true } },
      financials: { select: { annualRevenue: true, ownerMonthlyProfit: true, financialsVisibility: true } },
    },
  });
  return rows.map((r) => {
    const exact = r.financials?.financialsVisibility === "EXACT";
    return {
      price: r.price,
      type: r.type,
      category: { slug: r.category.slug },
      group: r.category.group,
      city: r.city.name,
      annualRevenue: exact ? (r.financials?.annualRevenue ?? null) : null,
      monthlyProfit: exact ? (r.financials?.ownerMonthlyProfit ?? null) : null,
    };
  });
}

/** Newest published listings for /feed.xml: public fields only, with the date they went up. */
export async function getFeedBusinesses(limit = 30) {
  return prisma.business.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, title: true, description: true, price: true, listingNumber: true, createdAt: true, category: { select: { name: true, slug: true } }, city: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

/** Sold listings the owner put first in "נמכרו לאחרונה", in this order (sale dates untouched: they drive "נמכר תוך…"). */
const SOLD_PINNED_FIRST = [1006];

export async function getRecentlySoldBusinesses(limit = 4) {
  const rows = await prisma.business.findMany({
    where: { status: "SOLD" },
    // The sold card adds how long it took to sell and the seller's message
    select: { ...CARD_SELECT, createdAt: true, soldAt: true, soldMessage: true, soldMessageAt: true },
    orderBy: { soldAt: "desc" },
  });
  // Pinned first, the rest newest sale first (the sort is stable)
  const rank = (n: number) => (SOLD_PINNED_FIRST.includes(n) ? SOLD_PINNED_FIRST.indexOf(n) : SOLD_PINNED_FIRST.length);
  return rows.sort((a, b) => rank(a.listingNumber) - rank(b.listingNumber)).slice(0, limit);
}

/** True when the category is the no-revenue software one (revenue range not required). */
export async function isPreRevenueCategory(categoryId: string): Promise<boolean> {
  if (!categoryId) return false;
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { slug: true } });
  return category?.slug === PRE_REVENUE_CATEGORY_SLUG;
}

/** True when the category is in the digital group (no street address). */
export async function isDigitalCategory(categoryId: string): Promise<boolean> {
  if (!categoryId) return false;
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { group: { select: { slug: true } } } });
  return category?.group.slug === DIGITAL_GROUP_SLUG;
}

export async function getCategoryGroups() {
  return prisma.categoryGroup.findMany({
    orderBy: { order: "asc" },
    include: { categories: { orderBy: { name: "asc" } } },
  });
}

/** The category groups in the order of the home page's row (lib/homeCategories). */
export async function getHomeCategoryGroups() {
  const [groups, listings] = await Promise.all([
    prisma.categoryGroup.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true, slug: true } }),
    prisma.business.findMany({
      where: { status: "PUBLISHED" },
      select: { type: true, category: { select: { group: { select: { slug: true } } } } },
    }),
  ]);
  return homeCategoryOrder(groups, listings);
}

export async function getCities() {
  return prisma.city.findMany({ orderBy: { name: "asc" } });
}

export type BusinessSearchFilters = {
  /** Free text: a kind of business, a place, a listing number or any word (lib/textSearch) */
  q?: string;
  region?: RegionValue;
  cityId?: string;
  /** One category, or several comma-separated (a type page such as מאפיות: מאפייה and בורקס) */
  categoryId?: string;
  groupId?: string;
  type?: "SALE" | "PARTNERSHIP" | "FRANCHISE" | "RENT";
  /** Only listings the seller marked as posted without a broker */
  direct?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minProfit?: number;
  maxProfit?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "profit_desc";
};

/** A category group matches by the listing's category, or by its type when that type is also a group (lib/listingTypeGroups). */
async function groupWhere(groupId: string): Promise<Prisma.BusinessWhereInput> {
  const group = await prisma.categoryGroup.findUnique({ where: { id: groupId }, select: { slug: true } });
  const types = group ? typesForGroupSlug(group.slug) : [];
  const byCategory = { category: { groupId } };
  return types.length ? { OR: [byCategory, { type: { in: types } }] } : byCategory;
}

/** Everything but the free text, which findByText adds */
async function searchWhere(filters: BusinessSearchFilters): Promise<Prisma.BusinessWhereInput> {
  const and: Prisma.BusinessWhereInput[] = [];

  if (filters.groupId) and.push(await groupWhere(filters.groupId));

  if (filters.minProfit !== undefined || filters.maxProfit !== undefined) {
    // Public profits only: filtering on an amount the seller hid would reveal it.
    // Listings without a public profit drop out while this filter is on.
    and.push({
      financials: {
        is: {
          financialsVisibility: "EXACT",
          ownerMonthlyProfit: { gte: filters.minProfit, lte: filters.maxProfit },
        },
      },
    });
  }

  return {
    status: "PUBLISHED",
    cityId: filters.cityId || undefined,
    city: filters.region ? { name: { in: [...getRegionCities(filters.region)] } } : undefined,
    categoryId: filters.categoryId ? { in: filters.categoryId.split(",") } : undefined,
    type: filters.type || undefined,
    viaBroker: filters.direct ? false : undefined,
    price: {
      gte: filters.minPrice,
      lte: filters.maxPrice,
    },
    AND: and,
  };
}

/**
 * The listings among `where` that fit the free text, by id, with how well they fit; null without a text.
 * shortcut: reads the text of every listing and matches in memory (one rule with the home page's map);
 * move to a search index at thousands of listings.
 */
async function findByText(q: string | undefined, where: Prisma.BusinessWhereInput): Promise<Map<string, number> | null> {
  if (!q?.trim()) return null;
  const rows = await prisma.business.findMany({
    where,
    select: {
      id: true,
      listingNumber: true,
      title: true,
      description: true,
      type: true,
      category: { select: { name: true, group: { select: { name: true } } } },
      city: { select: { name: true } },
    },
  });
  const found = searchText(rows, q, (row) => ({
    listingNumber: row.listingNumber,
    title: row.title,
    description: row.description,
    // A franchise café is a café by category and a franchise by type
    category: row.type === "FRANCHISE" ? `${row.category.name} | ${BUSINESS_TYPE_LABELS.FRANCHISE}` : row.category.name,
    group: row.category.group.name,
    city: row.city.name,
  }));
  return new Map([...found].map(([row, score]) => [row.id, score]));
}

export async function searchBusinesses(filters: BusinessSearchFilters) {
  // Listings in the home page's "עסקים נבחרים" show as מכירה מהירה here too
  const [filtersWhere, home] = await Promise.all([searchWhere(filters), getFeaturedBusinesses()]);
  const found = await findByText(filters.q, filtersWhere);
  const where = found ? { id: { in: [...found.keys()] } } : filtersWhere;
  const homeIds = home.map((b) => b.id);

  if (filters.sort === "profit_desc") {
    // Sorted here, not in SQL: only public profits may decide the order (sorting on
    // hidden ones would leak them), which Prisma can't express. Listings without a
    // public profit come last, newest first.
    const rows = await prisma.business.findMany({
      where,
      select: {
        ...CARD_SELECT,
        financials: { select: { revenueRange: true, ownerMonthlyProfit: true, financialsVisibility: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    const publicProfit = (row: (typeof rows)[number]) =>
      row.financials?.financialsVisibility === "EXACT" ? (row.financials.ownerMonthlyProfit ?? -Infinity) : -Infinity;
    return withShownTier(rows, homeIds)
      .map((row) => ({ row, profit: publicProfit(row) }))
      // Equal (incl. both -Infinity) → 0, keeping newest first; the sort is stable
      .sort((a, b) => (a.profit === b.profit ? 0 : b.profit - a.profit))
      .map(({ row: { financials, ...card } }) => ({
        ...card,
        // Back to what every card gets, so the profit never reaches the page
        financials: financials && { revenueRange: financials.revenueRange },
      }));
  }

  const orderBy =
    filters.sort === "price_asc"
      ? { price: { sort: "asc" as const, nulls: "last" as const } }
      : filters.sort === "price_desc"
        ? { price: { sort: "desc" as const, nulls: "last" as const } }
        : { createdAt: "desc" as const };

  const rows = await prisma.business.findMany({
    where,
    select: CARD_SELECT,
    orderBy,
  });
  if (filters.sort === "price_asc" || filters.sort === "price_desc") return withShownTier(rows, homeIds);
  // On the default order, promoted listings come first and ordinary listings added by the Ownit team last.
  // With a text, the ordinary ones that fit it best come before those that only mention it.
  const ordered = listedByOwnitLast(rows);
  if (found) ordered.sort((a, b) => (found.get(b.id) ?? 0) - (found.get(a.id) ?? 0));
  return sortByTier(ordered, homeIds);
}

export async function countBusinesses(filters: BusinessSearchFilters) {
  const where = await searchWhere(filters);
  const found = await findByText(filters.q, where);
  return found ? found.size : prisma.business.count({ where });
}

const CONTACT_SELECT = {
  contactName: true,
  contactEmail: true,
  contactPhone: true,
  useCustomContact: true,
  seller: { select: { fullName: true, email: true, phone: true } },
} as const;

/**
 * Admin only — includes the private contact details and the verification
 * documents' names (the files themselves are served by the access-checked route).
 */
export async function getPendingBusinesses() {
  const rows = await prisma.business.findMany({
    // Only listings whose package is paid (or older free listings sent back after an edit): an unpaid order isn't for review yet
    where: { status: "PENDING", billingStatus: { in: ["paid", "legacy_free"] } },
    select: {
      ...CARD_SELECT,
      ...CONTACT_SELECT,
      trafficReferrer: true,
      utmSource: true,
      utmCampaign: true,
      verificationStatus: true,
      verificationDocuments: {
        select: { id: true, fileName: true, uploadedAt: true },
        orderBy: { uploadedAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  return rows;
}

const FINANCIALS_SELECT = {
  revenueRange: true,
  annualRevenue: true,
  ownerMonthlyProfit: true,
  monthlyRent: true,
  otherMonthlyCosts: true,
  trend: true,
  financialsVisibility: true,
  businessAgeYears: true,
  employeeCount: true,
} as const;

type FinancialsRow = Prisma.BusinessFinancialsGetPayload<{ select: typeof FINANCIALS_SELECT }>;

/**
 * What the public may see of a listing's financials. When the seller chose
 * "range only", the exact amounts are dropped here — before anything reaches a
 * page — so they can't leak through rendering or serialization.
 */
function toPublicFinancials(row: FinancialsRow) {
  const { annualRevenue, ownerMonthlyProfit, monthlyRent, otherMonthlyCosts, ...rest } = row;
  if (row.financialsVisibility === "EXACT") {
    return { ...rest, annualRevenue, ownerMonthlyProfit, monthlyRent, otherMonthlyCosts };
  }
  return { ...rest, annualRevenue: null, ownerMonthlyProfit: null, monthlyRent: null, otherMonthlyCosts: null };
}

/**
 * Public business page — deliberately excludes the private contact details and
 * the verification documents, and applies the seller's financials visibility.
 */
export async function getBusinessById(where: Prisma.BusinessWhereUniqueInput) {
  const business = await prisma.business.findUnique({
    where,
    select: {
      id: true,
      listingNumber: true,
      title: true,
      type: true,
      status: true,
      price: true,
      address: true,
      addressPrivate: true,
      reasonForSale: true,
      ownerSupport: true,
      viaBroker: true,
      description: true,
      mainImageUrl: true,
      verificationStatus: true,
      isFeatured: true,
      // The seller's message on a sold listing, for the admin's editor (public on the sold card anyway)
      soldMessage: true,
      soldMessageAt: true,
      sellerId: true,
      categoryId: true,
      cityId: true,
      createdAt: true,
      updatedAt: true,
      category: { select: { name: true, slug: true, groupId: true, group: { select: { name: true, slug: true } } } },
      city: { select: { name: true } },
      images: { select: { id: true, url: true }, orderBy: { order: "asc" } },
      financials: { select: FINANCIALS_SELECT },
      partnershipDetails: { select: { partnerType: true } },
    },
  });
  if (!business) return null;
  return { ...business, financials: business.financials ? toPublicFinancials(business.financials) : null };
}

/** Listings created before contact details were stored fall back to the seller's account. */
export function resolveContact(business: {
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  useCustomContact: boolean;
  seller: { fullName: string; email: string; phone: string | null };
}) {
  return {
    name: business.contactName ?? business.seller.fullName,
    email: business.contactEmail ?? business.seller.email,
    phone: business.contactPhone ?? business.seller.phone,
    isCustom: business.useCustomContact,
  };
}

/**
 * Up to `limit` published listings like this one, for the inquiry thank-you
 * state: same category first (closest price first), then other categories
 * within ±50% of the price.
 */
export async function getSimilarBusinesses(business: { id: string; categoryId: string; price: ListingPrice }, limit = 3) {
  const sameCategory = await prisma.business.findMany({
    where: { status: "PUBLISHED", categoryId: business.categoryId, NOT: { id: business.id } },
    select: CARD_SELECT,
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  // Without a price there's nothing to be close to: the newest in the category
  if (business.price == null) return sameCategory.slice(0, limit);

  const price = Number(business.price);
  const byCloseness = <T extends { price: ListingPrice }>(a: T, b: T) => priceDistance(a.price, price) - priceDistance(b.price, price);
  const picked = sameCategory.sort(byCloseness).slice(0, limit);
  if (picked.length >= limit) return picked;

  const similarPrice = await prisma.business.findMany({
    where: {
      status: "PUBLISHED",
      NOT: [{ id: business.id }, { categoryId: business.categoryId }],
      price: { gte: price * 0.5, lte: price * 1.5 },
    },
    select: CARD_SELECT,
    take: 20,
  });
  return [...picked, ...similarPrice.sort(byCloseness)].slice(0, limit);
}

/** The canonical listing path behind a short /l/<number> link, if it exists. */
export async function getListingPathByNumber(listingNumber: number) {
  const row = await prisma.business.findUnique({
    where: { listingNumber },
    select: { id: true, listingNumber: true, category: { select: { slug: true } }, city: { select: { name: true } } },
  });
  return row ? getListingPath(row) : null;
}

// Pending or rejected listings stay favorited but aren't shown until they're public again
export async function getUserFavoriteBusinesses(userId: string) {
  const rows = await prisma.favorite.findMany({
    where: { userId, business: { status: { in: ["PUBLISHED", "SOLD"] } } },
    select: { business: { select: CARD_SELECT } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) => row.business);
}

export async function getUserSavedSearches(userId: string) {
  return prisma.savedSearch.findMany({
    where: { userId },
    include: { city: true, category: true, group: true },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * The category groups with the most live listings (footer links), most first.
 * The footer is on every page, so the count runs at most hourly, not per request.
 */
export const getTopCategoryGroups = unstable_cache(countTopCategoryGroups, ["top-category-groups"], { revalidate: 3600 });

async function countTopCategoryGroups(limit = 6) {
  const rows = await prisma.business.findMany({
    where: { status: "PUBLISHED" },
    select: { category: { select: { group: { select: { name: true, slug: true } } } } },
  });
  const counts = new Map<string, { name: string; slug: string; count: number }>();
  for (const { category } of rows) {
    const g = counts.get(category.group.slug) ?? { ...category.group, count: 0 };
    g.count += 1;
    counts.set(g.slug, g);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

/** Live listing numbers for the about page and llms.txt: listings, and how many cities and category groups they span. */
export const getSiteStats = unstable_cache(
  async () => {
    const [rows, sold] = await Promise.all([
      prisma.business.findMany({
        where: { status: "PUBLISHED" },
        select: { cityId: true, category: { select: { groupId: true } } },
      }),
      prisma.business.count({ where: { status: "SOLD" } }),
    ]);
    return {
      listings: rows.length,
      sold,
      cities: new Set(rows.map((r) => r.cityId)).size,
      categories: new Set(rows.map((r) => r.category.groupId)).size,
    };
  },
  ["site-stats"],
  { revalidate: 3600 }
);
