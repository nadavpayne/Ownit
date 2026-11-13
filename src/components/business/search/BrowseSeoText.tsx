import Link from "next/link";
import type { BrowseSeo } from "@/lib/seo/browseSeo";
import { GUIDE_BODY_CLASS } from "@/components/guides/GuideArticle";

/** A city or category page's SEO text, under the listings and above the related pages, ending with its guide. */
export function BrowseSeoText({ seo }: { seo: BrowseSeo | undefined }) {
  if (!seo) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-10">
      <div className="max-w-3xl">
        <h2 className="text-xl font-bold text-slate-900">{seo.heading}</h2>
        <div className={GUIDE_BODY_CLASS} dangerouslySetInnerHTML={{ __html: seo.html }} />
        {seo.guide && (
          <p className="mt-3">
            <Link href={seo.guide.path} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
              {seo.guide.label} ←
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
