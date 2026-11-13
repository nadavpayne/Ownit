import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GUIDES, getGuide, isMarkdownGuide } from "@/content/guides";
import { MARKDOWN_GUIDES } from "@/content/guides/markdownGuides";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { GuideArticle } from "@/components/guides/GuideArticle";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/jsonLd";
import { socialMetadata } from "@/lib/seo/social";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return { title: "המדריך לא נמצא", robots: { index: false } };
  const path = `/guides/${guide.slug}`;
  // A markdown guide's title already ends in "| Ownit", so it skips the layout's template
  const title = isMarkdownGuide(guide) ? guide.metaTitle : `${guide.title} | Ownit`;
  return {
    title: { absolute: title },
    description: guide.description,
    alternates: { canonical: path },
    robots: guide.reviewed ? undefined : { index: false },
    ...socialMetadata({ title, description: guide.description, url: path }),
  };
}

// One guide: a markdown guide, or the older guide written in code. A draft carries a note on top.
export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const path = `/guides/${guide.slug}`;
  const markdown = isMarkdownGuide(guide);
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({
            title: guide.title,
            description: guide.description,
            path,
            published: markdown ? guide.modified : guide.published,
            updated: guide.modified,
          }),
          breadcrumbJsonLd([
            { name: "דף הבית", path: "/" },
            { name: "מדריכים", path: "/guides" },
            { name: guide.title, path },
          ]),
          markdown && guide.faqs.length ? faqJsonLd(guide.faqs) : null,
        ]}
      />
      {markdown ? (
        <GuideArticle guide={guide} />
      ) : (
        <>
          {!guide.reviewed && (
            <p role="note" className="mx-auto mt-6 max-w-3xl rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              טיוטה – ממתינה לבדיקה ולאישור. לא מוצגת באתר החי ולא נשלחת למנועי חיפוש עד שתסומן כמאושרת (reviewed: true).
            </p>
          )}
          <LegalDocument content={guide} />
        </>
      )}
    </>
  );
}

/** Every guide is built at deploy time, so the content is in the HTML without JavaScript. */
export function generateStaticParams() {
  return [...new Set([...MARKDOWN_GUIDES, ...GUIDES].map((g) => g.slug))].map((slug) => ({ slug }));
}
