import { prisma } from "@/lib/prisma";

const SNIPPET_LENGTH = 170;

/** The start of each listing's description, as one line cut at a word, for the bigger cards of paid packages (TierCard). */
export async function getDescriptionSnippets(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const rows = await prisma.business.findMany({ where: { id: { in: ids } }, select: { id: true, description: true } });
  return Object.fromEntries(rows.map((r) => [r.id, snippet(r.description)]));
}

function snippet(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= SNIPPET_LENGTH) return flat;
  const cut = flat.slice(0, SNIPPET_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : SNIPPET_LENGTH)}…`;
}
