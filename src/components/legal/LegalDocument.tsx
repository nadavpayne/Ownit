import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_DETAILS } from "@/content/legal/config";
import type { LegalBlock, LegalDocumentContent } from "@/content/legal/types";

const LINK_CLASS = "font-semibold text-brand-700 underline-offset-2 hover:underline";

// **bold** and [label](href). A bare [placeholder] has no "(href)" after it, so it stays text.
const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    const [, bold, label, href] = match;
    if (bold !== undefined) {
      parts.push(
        <strong key={index} className="font-semibold text-slate-900">
          <Inline text={bold} />
        </strong>,
      );
    } else if (href.startsWith("/")) {
      parts.push(
        <Link key={index} href={href} className={LINK_CLASS}>
          {label}
        </Link>,
      );
    } else {
      parts.push(
        <a key={index} href={href} className={LINK_CLASS}>
          {label}
        </a>,
      );
    }
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function ContactCard() {
  const { entityName, privacyEmail, phone } = LEGAL_DETAILS;
  return (
    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
      <dt className="text-slate-500">מפעילת האתר</dt>
      <dd className="font-semibold text-slate-900">{entityName}</dd>
      <dt className="text-slate-500">אימייל</dt>
      <dd>
        <a href={`mailto:${privacyEmail}`} className={LINK_CLASS} dir="ltr">
          {privacyEmail}
        </a>
      </dd>
      <dt className="text-slate-500">טלפון</dt>
      <dd>
        <a href={`tel:${phone.replace(/-/g, "")}`} className={LINK_CLASS} dir="ltr">
          {phone}
        </a>
      </dd>
    </dl>
  );
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case "p":
      return (
        <p className="mt-3">
          <Inline text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className="mt-3 flex list-disc flex-col gap-1.5 ps-6 marker:text-brand-600">
          {block.items.map((item) => (
            <li key={item}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "contact":
      return <ContactCard />;
  }
}

/** Shared layout for /privacy and /terms: same look as the accessibility statement, plus a table of contents. */
export function LegalDocument({ content }: { content: LegalDocumentContent }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 leading-relaxed text-slate-700">
      <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{content.title}</h1>
      <p className="mt-2 text-sm text-slate-500">עודכן לאחרונה: {content.updated}</p>

      {content.intro.map((text) => (
        <p key={text} className="mt-6">
          <Inline text={text} />
        </p>
      ))}

      <nav aria-labelledby="toc-title" className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <h2 id="toc-title" className="text-base font-bold text-slate-900">
          תוכן עניינים
        </h2>
        <ol className="mt-3 list-decimal ps-6 text-sm marker:text-slate-500 sm:columns-2 sm:gap-x-10">
          {content.sections.map((section) => (
            <li key={section.id} className="mb-1.5 break-inside-avoid">
              <a href={`#${section.id}`} className={LINK_CLASS}>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {content.sections.map((section, i) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="mt-10 scroll-mt-24">
          <h2 id={`${section.id}-title`} className="text-lg font-bold text-slate-900">
            {i + 1}. {section.title}
          </h2>
          {section.blocks.map((block, j) => (
            <Block key={j} block={block} />
          ))}
        </section>
      ))}
    </article>
  );
}
