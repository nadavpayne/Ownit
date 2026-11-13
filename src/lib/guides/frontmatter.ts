// The YAML-style frontmatter at the top of content/guides/*.md. Only the flat forms those files
// use: `key: value`, `key: "quoted"`, `key: [a, b]`, `key: true|false`. No UI, no I/O.

export type FrontmatterValue = string | boolean | string[];

/** Splits a markdown file into its frontmatter fields and the body after the closing `---`. */
export function parseFrontmatter(raw: string): { data: Record<string, FrontmatterValue>; body: string } {
  const match = raw.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw };
  const data: Record<string, FrontmatterValue> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (field) data[field[1]] = parseValue(field[2].trim());
  }
  return { data, body: match[2] };
}

/** One value: a quoted string, a [list], a boolean, or the bare text. */
function parseValue(value: string): FrontmatterValue {
  if (value === "true" || value === "false") return value === "true";
  if (value.startsWith("[") && value.endsWith("]")) {
    return value.slice(1, -1).split(",").map((item) => unquote(item.trim())).filter(Boolean);
  }
  return unquote(value);
}

const unquote = (value: string) => (/^(["']).*\1$/.test(value) ? value.slice(1, -1) : value);
