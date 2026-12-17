import type { ReactNode } from "react";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import type { LandingContent } from "@/content/landing";
import { faqJsonLd } from "@/lib/seo/jsonLd";

// The extra sections and FAQ under the listings on a category / city landing page
// (content in src/content/landing.ts). The FAQ also goes out as FAQPage JSON-LD.

/** **bold** and [internal links](/path): the only markup the landing copy uses. */
function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\((\/[^)\s]*)\)/g)) {
    parts.push(text.slice(last, m.index));
    parts.push(
      m[1] !== undefined ? (
        <strong key={m.index} className="font-semibold text-slate-900">{m[1]}</strong>
      ) : (
        <Link key={m.index} href={m[3]} className="font-semibold text-brand-700 underline-offset-2 hover:underline">{m[2]}</Link>
      ),
    );
    last = m.index + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

export function LandingSections({ content }: { content: LandingContent }) {
  return (
    <section className="mx-auto max-w-3xl px-4 pb-16 leading-relaxed text-slate-700">
      <JsonLd data={[faqJsonLd(content.faq)]} />

      {content.sections.map((section) => (
        <div key={section.title} className="mt-10 first:mt-0">
          <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
          {section.paragraphs.map((p) => (
            <p key={p} className="mt-3">
              <Inline text={p} />
            </p>
          ))}
          {section.link && (
            <p className="mt-3">
              {section.link.before}{" "}
              <Link href={section.link.href} className="font-semibold text-brand-700 underline-offset-2 hover:underline">{section.link.label}</Link>
            </p>
          )}
        </div>
      ))}

      <div className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">שאלות נפוצות</h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {content.faq.map((item) => (
            <details key={item.question} className="group p-5">
              <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden">
                <h3 className="inline">{item.question}</h3>
              </summary>
              <p className="mt-3 text-slate-600">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
