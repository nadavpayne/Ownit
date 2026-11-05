// DB reads for the quiz result: the categories it can match and the live listings
// that fit the buyer's budget and region.

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { CARD_SELECT } from "@/lib/queries";
import { getRegionCities } from "@/lib/regions";
import { pickMatches, pickPersona, scoreCategories, type QuizAnswers } from "@/lib/quiz/scoring";

/** Top of each budget range; a listing priced up to it fits. */
const BUDGET_MAX: Record<QuizAnswers["budget"], number | undefined> = {
  UP_TO_250K: 250_000,
  FROM_250K_TO_500K: 500_000,
  FROM_500K_TO_1M: 1_000_000,
  FROM_1M_TO_3M: 3_000_000,
  ABOVE_3M: undefined,
};

export type QuizCategory = { slug: string; name: string; group: { id: string; slug: string; name: string } };

/** Every category by slug, with its group. */
export async function getQuizCategories(): Promise<Record<string, QuizCategory>> {
  const rows = await prisma.category.findMany({ select: { slug: true, name: true, group: { select: { id: true, slug: true, name: true } } } });
  return Object.fromEntries(rows.map((r) => [r.slug, r]));
}

/** Published listings within the budget (or without a price) and region. */
function fitsBuyer(answers: Pick<QuizAnswers, "budget" | "region">): Prisma.BusinessWhereInput {
  const max = BUDGET_MAX[answers.budget];
  return {
    status: "PUBLISHED",
    ...(max === undefined ? {} : { OR: [{ price: null }, { price: { lte: max } }] }),
    ...(answers.region === "ANY" ? {} : { city: { name: { in: [...getRegionCities(answers.region)] } } }),
  };
}

/** How many fitting listings each category slug has (slugs with none are left out). */
export async function countFittingListings(slugs: string[], answers: Pick<QuizAnswers, "budget" | "region">) {
  const rows = await prisma.business.groupBy({
    by: ["categoryId"],
    where: { ...fitsBuyer(answers), category: { slug: { in: slugs } } },
    _count: { _all: true },
  });
  const categories = await prisma.category.findMany({ where: { id: { in: rows.map((r) => r.categoryId) } }, select: { id: true, slug: true } });
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));
  return Object.fromEntries(rows.map((r) => [slugById.get(r.categoryId)!, r._count._all]));
}

/** Up to `limit` fitting listings from the matched categories, best match first. */
export async function getFittingListings(slugs: string[], answers: Pick<QuizAnswers, "budget" | "region">, limit = 3) {
  const rows = await prisma.business.findMany({
    where: { ...fitsBuyer(answers), category: { slug: { in: slugs } } },
    select: CARD_SELECT,
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return rows.sort((a, b) => slugs.indexOf(a.category.slug) - slugs.indexOf(b.category.slug)).slice(0, limit);
}

export type QuizResult = Awaited<ReturnType<typeof getQuizResult>>;

/** Persona and up to three matches (with category names and fitting-listing counts) for a set of answers. */
export async function getQuizResult(answers: QuizAnswers) {
  const scores = scoreCategories(answers.picks);
  const [categories, live] = await Promise.all([getQuizCategories(), countFittingListings([...scores.keys()], answers)]);
  const groupOf = Object.fromEntries(Object.values(categories).map((c) => [c.slug, c.group.slug]));
  const matches = pickMatches(scores, groupOf).map((m) => ({ ...m, category: categories[m.slug], fitting: live[m.slug] ?? 0 }));
  return { persona: pickPersona(scores, matches[0]?.slug), matches };
}

/** The budget as a saved-search price range ("-250000"; "" for no ceiling), for the dream-business alert. */
export function budgetPriceRange(budget: QuizAnswers["budget"]): string {
  const max = BUDGET_MAX[budget];
  return max === undefined ? "" : `-${max}`;
}
