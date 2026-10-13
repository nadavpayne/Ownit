"use server";

import { randomUUID } from "crypto";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBusinessViewCounts, todayInIsrael, type ViewCounts } from "@/lib/views";

const VISITOR_COOKIE = "ownit_vid";
const UUID_RE = /^[0-9a-f-]{36}$/;
// Automated browsers that do run the page's JavaScript still shouldn't count
const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse/i;

/**
 * Called by the business page once it has loaded in a browser (so link prefetches
 * and crawlers that don't run JS never count). Records at most one view per
 * visitor per day — the seller and admins included — and returns the fresh counts.
 */
export async function recordBusinessView(businessId: string): Promise<ViewCounts> {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { status: true },
  });
  if (!business) return { today: 0, month: 0 };

  const session = await auth();
  const userAgent = (await headers()).get("user-agent") ?? "";
  const isPublic = business.status === "PUBLISHED" || business.status === "SOLD";

  if (isPublic && !BOT_RE.test(userAgent)) {
    const visitorId = session?.user?.id ? `user:${session.user.id}` : await anonymousVisitorId();
    const { count } = await prisma.businessView.createMany({
      data: [{ businessId, visitorId, day: todayInIsrael() }],
      skipDuplicates: true,
    });
    // Lifetime total, counted the same way (once per visitor per day)
    if (count > 0) {
      await prisma.business.update({ where: { id: businessId }, data: { viewCount: { increment: 1 } } });
    }
  }

  return getBusinessViewCounts(businessId);
}

async function anonymousVisitorId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(VISITOR_COOKIE)?.value;
  if (existing && UUID_RE.test(existing)) return `anon:${existing}`;

  const id = randomUUID();
  jar.set(VISITOR_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  });
  return `anon:${id}`;
}
