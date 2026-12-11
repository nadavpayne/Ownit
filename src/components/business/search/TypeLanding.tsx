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
import { TYPE_PAGES, typePageMinListings, typePath, type FaqItem, type GuideSection, type Rich } from "@/lib/seo/typePages";

// One kind of business across the country (/businesses/type/pizzeria): the /businesses search
// preset to its categories, with its own title, intro, guide and FAQ. 404 for unknown slugs.

/** The page text, its categories and its live listing count. */
async function load(slug: string) {
  const page = TYPE_PAGES[slug];
  if (!page) notFound();
  const { groups } = await getBrowseData();
  const categories = groups.flatMap((g) => g.categories.map((c) => ({ ...c, group: g }))).filter((c) => page.categories.includes(c.slug));
  if (categories.length === 0) notFound();
  // Several categories travel as one comma-separated categoryId (lib/queries reads both forms)
  const categoryId = categories.map((c) => c.id).join(",");
  const count = await countBusinesses({ categoryId });
  return { page, group: categories[0].group, categoryId, count, path: typePath(slug) };
}

export async function typeLandingMetadata(slug: string): Promise<Metadata> {
  const { page, count, path } = await load(slug);
  const title = `${page.title} | Ownit`;
  return {
    // The title already ends in "| Ownit"; the layout template would add it twice
    title: { absolute: title },
    description: page.description,
    alternates: { canonical: path },
    // Too few listings is thin content: out of search results, links still followed (the category pages' rule)
    robots: count < typePageMinListings(slug) ? { index: false, follow: true } : undefined,
    ...socialMetadata({ title, description: page.description, url: path }),
  };
}

export async function TypeLanding({ slug }: { slug: string }) {
  const { page, group, categoryId, path } = await load(slug);
  const crumbs = [
    { name: "דף הבית", path: "/" },
    { name: "עסקים למכירה", path: "/businesses" },
    { name: group.name, path: browsePath({ category: group.slug }) },
    { name: page.heading, path },
  ];
  return (
    <>
      <BrowseView
        state={parseSearchParams({ categoryId })}
        heading={page.heading}
        intro={() => <p>{page.intro}</p>}
        resultsHeading={(count) => (count ? page.resultsHeading(count) : undefined)}
        crumbs={crumbs}
        ownCategories={page.categories}
      />
      <div className="mx-auto max-w-3xl space-y-10 px-4 pb-12">
        {page.afterResults && <p className="text-slate-600">{withLink(page.afterResults)}</p>}
        {page.guide && <Guide sections={page.guide} />}
        <Faq items={page.faq} heading={page.faqHeading ?? "שאלות נפוצות"} />
        {(page.author || page.disclaimer) && (
          <footer className="space-y-2 border-t border-slate-200 pt-6 text-sm text-slate-500">
            {page.author && <p className="font-semibold text-slate-700">{page.author}</p>}
            {page.disclaimer && <p>{page.disclaimer}</p>}
          </footer>
        )}
      </div>
    </>
  );
}

/** Text with its link label (named in the text) turned into the link. */
export function withLink({ text, link }: Rich) {
  const at = link ? text.indexOf(link.label) : -1;
  if (!link || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <Link href={link.href} className="font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-800">
        {link.label}
      </Link>
      {text.slice(at + link.label.length)}
    </>
  );
}

/** The buyer's guide under the listings: H2 / H3 sections, the first paragraph being the direct answer. */
export function Guide({ sections }: { sections: GuideSection[] }) {
  return (
    <div className="space-y-6">
      {sections.map((s) => {
        const Heading = s.level === 3 ? "h3" : "h2";
        return (
          <section key={s.heading}>
            <Heading className={s.level === 3 ? "text-lg font-bold text-slate-800" : "text-xl font-bold text-slate-900"}>{s.heading}</Heading>
            {s.paragraphs.map((p) => (
              <p key={p.text} className="mt-2 leading-relaxed text-slate-600">
                {withLink(p)}
              </p>
            ))}
          </section>
        );
      })}
    </div>
  );
}

/** The questions as shown, and the same text as FAQPage JSON-LD. */
export function Faq({ items, heading }: { items: FaqItem[]; heading: string }) {
  return (
    <section aria-labelledby="faq-title">
      <JsonLd data={faqJsonLd(items)} />
      <h2 id="faq-title" className="mb-4 text-xl font-bold text-slate-900">{heading}</h2>
      <dl className="space-y-5">
        {items.map((item) => (
          <div key={item.question}>
            <dt className="font-bold text-slate-800">{item.question}</dt>
            <dd className="mt-1 leading-relaxed text-slate-600">{withLink({ text: item.answer, link: item.link })}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
