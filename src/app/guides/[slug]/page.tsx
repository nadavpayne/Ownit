import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGuide } from "@/content/guides";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { socialMetadata } from "@/lib/seo/social";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return { title: "המדריך לא נמצא", robots: { index: false } };
  const path = `/guides/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: path },
    robots: guide.reviewed ? undefined : { index: false },
    ...socialMetadata({ title: `${guide.title} | Ownit`, description: guide.description, url: path }),
  };
}

// One guide. A draft (not yet reviewed) exists only where drafts show, with a banner on top.
export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const path = `/guides/${guide.slug}`;
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({ title: guide.title, description: guide.description, path, published: guide.published, updated: guide.modified }),
          breadcrumbJsonLd([
            { name: "דף הבית", path: "/" },
            { name: "מדריכים", path: "/guides" },
            { name: guide.title, path },
          ]),
        ]}
      />
      {!guide.reviewed && (
        <p role="note" className="mx-auto mt-6 max-w-3xl rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          טיוטה – ממתינה לבדיקה ולאישור. לא מוצגת באתר החי ולא נשלחת למנועי חיפוש עד שתסומן כמאושרת (reviewed: true).
        </p>
      )}
      <LegalDocument content={guide} />
    </>
  );
}
