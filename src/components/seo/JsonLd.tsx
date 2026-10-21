/** Renders schema.org data as <script type="application/ld+json">; skips null entries. */
export function JsonLd({ data }: { data: object | null | (object | null)[] }) {
  const items = (Array.isArray(data) ? data : [data]).filter((d): d is object => d != null);
  if (items.length === 0) return null;
  // "<" escaped so seller text can't close the script tag
  const json = JSON.stringify(items.length === 1 ? items[0] : items).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
