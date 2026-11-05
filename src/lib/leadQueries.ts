import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { formatRelative } from "@/lib/format";
import { LEAD_STATUSES, SLA_FORWARDED_MS, SLA_WAITING_MS, type LeadStatusValue } from "@/lib/leads";

// Admin-only queries for the leads panel. Callers must check the ADMIN role first.

export type LeadFilters = {
  status?: string;
  listingId?: string;
  q?: string;
  sort?: string; // "newest" (default) | "oldest"
};

/** Phones are stored as local digits (0501234567); search the same way. */
function phoneQuery(q: string): string | null {
  let digits = q.replace(/\D/g, "");
  if (digits.startsWith("972")) digits = `0${digits.slice(3)}`;
  return digits.length >= 3 ? digits : null;
}

/** Same buyer = same normalized phone, or same email ignoring case. */
function sameBuyer(a: { phone: string; email: string }, b: { phone: string; email: string }) {
  return a.phone === b.phone || a.email.toLowerCase() === b.email.toLowerCase();
}

export async function getLeads(filters: LeadFilters) {
  const status = (LEAD_STATUSES as readonly string[]).includes(filters.status ?? "")
    ? (filters.status as LeadStatusValue)
    : undefined;
  const q = filters.q?.trim().slice(0, 100) ?? "";
  const phone = phoneQuery(q);

  const where: Prisma.LeadWhereInput = {
    status,
    listingId: filters.listingId || undefined,
    OR: q
      ? [
          { fullName: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          ...(phone ? [{ phone: { contains: phone } }] : []),
        ]
      : undefined,
  };

  const [leads, everyone] = await Promise.all([
    prisma.lead.findMany({
      where,
      select: {
        id: true,
        createdAt: true,
        fullName: true,
        phone: true,
        email: true,
        message: true,
        newsletterOptIn: true,
        userId: true,
        status: true,
        forwardedAt: true,
        listing: { select: { id: true, title: true } },
        quizResult: true,
        // Last status change, for the "no movement for 3 days" flag
        activities: {
          where: { toStatus: { not: null } },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
      orderBy: { createdAt: filters.sort === "oldest" ? "asc" : "desc" },
      take: 500,
    }),
    // Lightweight pass over all leads to count how many businesses each buyer contacted
    prisma.lead.findMany({ select: { phone: true, email: true, listingId: true } }),
  ]);

  const now = Date.now();
  return leads.map(({ activities, ...lead }) => {
    const listings = new Set(everyone.filter((o) => sameBuyer(o, lead)).map((o) => o.listingId ?? "deleted"));
    const statusChangedAt = activities[0]?.createdAt ?? lead.forwardedAt ?? lead.createdAt;
    return {
      ...lead,
      createdAgo: formatRelative(lead.createdAt, now),
      buyerListingCount: listings.size,
      // SLA flags: waiting for a first look, or forwarded with no movement since
      waitingTooLong: (lead.status === "NEW" || lead.status === "IN_REVIEW") && now - lead.createdAt.getTime() > SLA_WAITING_MS,
      forwardedStale: lead.status === "FORWARDED" && now - statusChangedAt.getTime() > SLA_FORWARDED_MS,
    };
  });
}

export async function getLeadStatusCounts(): Promise<Record<LeadStatusValue, number> & { total: number }> {
  const groups = await prisma.lead.groupBy({ by: ["status"], _count: { _all: true } });
  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatusValue, number>;
  let total = 0;
  for (const g of groups) {
    counts[g.status] = g._count._all;
    total += g._count._all;
  }
  return { ...counts, total };
}

/** Listings that have at least one lead, for the listing filter. */
export async function getListingsWithLeads() {
  return prisma.business.findMany({
    where: { leads: { some: {} } },
    select: { id: true, title: true },
    orderBy: { title: "asc" },
  });
}

export async function getLeadById(id: string) {
  return prisma.lead.findUnique({
    where: { id },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          price: true,
          status: true,
          city: { select: { name: true } },
          listingNumber: true, category: { select: { name: true, slug: true } },
          // Seller contact — admin only
          contactName: true,
          contactEmail: true,
          contactPhone: true,
          useCustomContact: true,
          seller: { select: { fullName: true, email: true, phone: true } },
        },
      },
      user: { select: { fullName: true, email: true } },
      forwardedBy: { select: { fullName: true } },
      activities: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          fromStatus: true,
          toStatus: true,
          note: true,
          createdAt: true,
          actor: { select: { fullName: true } },
        },
      },
    },
  });
}

/** The same buyer's other inquiries (matched by phone or email), newest first. */
export async function getBuyerHistory(lead: { id: string; phone: string; email: string }) {
  return prisma.lead.findMany({
    where: {
      id: { not: lead.id },
      OR: [{ phone: lead.phone }, { email: { equals: lead.email, mode: "insensitive" } }],
    },
    select: { id: true, createdAt: true, status: true, listing: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/** Published listings the admin can offer this buyer instead (excludes the lead's own listing). */
export async function getSuggestableListings(excludeId: string | null) {
  return prisma.business.findMany({
    where: { status: "PUBLISHED", NOT: excludeId ? { id: excludeId } : undefined },
    select: { id: true, title: true, price: true, city: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getListingTitles(ids: string[]) {
  if (ids.length === 0) return [];
  return prisma.business.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } });
}
