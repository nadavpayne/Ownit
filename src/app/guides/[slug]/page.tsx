import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGuide } from "@/content/guides";
import { MARKDOWN_GUIDES } from "@/content/guides/markdownGuides";
import { GuideArticle } from "@/components/guides/GuideArticle";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/jsonLd";
import { socialMetadata } from "@/lib/seo/social";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return { title: "המדריך לא נמצא", robots: { index: false } };
  const path = `/guides/${guide.slug}`;
  // The guide's title already ends in "| Ownit", so it skips the layout's template
  const title = guide.metaTitle;
  return {
    title: { absolute: title },
    description: guide.description,
    alternates: { canonical: path },
    robots: guide.reviewed ? undefined : { index: false },
    ...socialMetadata({ title, description: guide.description, url: path }),
  };
}

// One guide, with a note on top while it waits for review.
export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const path = `/guides/${guide.slug}`;
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({
            title: guide.title,
            description: guide.description,
            path,
            published: guide.modified,
            updated: guide.modified,
          }),
          breadcrumbJsonLd([
            { name: "דף הבית", path: "/" },
            { name: "מדריכים", path: "/guides" },
            { name: guide.title, path },
          ]),
          guide.faqs.length ? faqJsonLd(guide.faqs) : null,
        ]}
      />
      <GuideArticle guide={guide} />
    </>
  );
}

/** Every guide is built at deploy time, so the content is in the HTML without JavaScript. */
export function generateStaticParams() {
  return MARKDOWN_GUIDES.map((g) => ({ slug: g.slug }));
}
