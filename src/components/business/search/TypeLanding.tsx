import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrowseView } from "@/components/business/search/BrowseView";
import { JsonLd } from "@/components/seo/JsonLd";
import { getBrowseData } from "@/lib/browse";
import { parseSearchParams } from "@/lib/businessSearch";
import { countBusinesses } from "@/lib/queries";
import { faqJsonLd } from "@/lib/seo/jsonLd";
import { socialMetadata } from "@/lib/seo/social";
import { browsePath } from "@/lib/seo/slugs";
import { TYPE_PAGES, typePath, type FaqItem } from "@/lib/seo/typePages";

// One kind of business across the country (/businesses/type/pizzeria): the /businesses search
// preset to a single category, with its own title, intro and FAQ. 404 for categories without a page.

/** The category, its page text and its live listing count. */
async function load(slug: string) {
  const page = TYPE_PAGES[slug];
  const { groups } = await getBrowseData();
  const group = groups.find((g) => g.categories.some((c) => c.slug === slug));
  const category = group?.categories.find((c) => c.slug === slug);
  if (!page || !group || !category) notFound();
  const count = await countBusinesses({ categoryId: category.id });
  return { page, group, category, count, path: typePath(slug) };
}

export async function typeLandingMetadata(slug: string): Promise<Metadata> {
  const { page, count, path } = await load(slug);
  return {
    // The brief's full title already ends in "| Ownit"; the layout template would add it twice
    title: { absolute: `${page.title} | Ownit` },
    description: page.description,
    alternates: { canonical: path },
    // Empty: out of search results until a listing comes in (the sitemap skips it too)
    robots: count === 0 ? { index: false } : undefined,
    ...socialMetadata({ title: `${page.title} | Ownit`, description: page.description, url: path }),
  };
}

export async function TypeLanding({ slug }: { slug: string }) {
  const { page, group, category, path } = await load(slug);
  const crumbs = [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    { name: group.name, path: browsePath({ category: group.slug }) },
    { name: page.heading, path },
  ];
  return (
    <>
      <BrowseView
        state={parseSearchParams({ categoryId: category.id })}
        heading={page.heading}
        intro={() => <p>{page.intro}</p>}
        resultsHeading={(count) => (count ? page.resultsHeading(count) : undefined)}
        crumbs={crumbs}
        ownCategory={slug}
      />
      <Faq items={page.faq} />
    </>
  );
}

/** The answer with its link label (named in the text) turned into the link. */
function withLink({ answer, link }: FaqItem) {
  const at = link ? answer.indexOf(link.label) : -1;
  if (!link || at < 0) return answer;
  return (
    <>
      {answer.slice(0, at)}
      <Link href={link.href} className="font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-800">
        {link.label}
      </Link>
      {answer.slice(at + link.label.length)}
    </>
  );
}

/** The questions as shown, and the same text as FAQPage JSON-LD. */
function Faq({ items }: { items: FaqItem[] }) {
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-4 pb-12">
      <JsonLd data={faqJsonLd(items)} />
      <h2 id="faq-title" className="mb-4 text-xl font-bold text-slate-900">שאלות נפוצות</h2>
      <dl className="space-y-5">
        {items.map((item) => (
          <div key={item.question}>
            <dt className="font-bold text-slate-800">{item.question}</dt>
            <dd className="mt-1 leading-relaxed text-slate-600">{withLink(item)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
