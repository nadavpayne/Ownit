// One-off for the Vercel → Cloudflare move: copies every listing photo (listings/…) from the public
// Vercel Blob store into the ownit-photos R2 bucket, keeping the same key. Skips keys already copied
// (listed in the state file), so it can run again right before the switch to pick up new photos.
// Usage: BLOB_READ_WRITE_TOKEN=… node scripts/copy-photos-to-r2.mjs <work dir>
import { list } from "@vercel/blob";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir || !process.env.BLOB_READ_WRITE_TOKEN) throw new Error("usage: BLOB_READ_WRITE_TOKEN=… node scripts/copy-photos-to-r2.mjs <work dir>");
mkdirSync(dir, { recursive: true });
const stateFile = path.join(dir, "copied.json");
const copied = new Set(existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : []);

/** Every blob under listings/, across all pages of the listing. */
async function allPhotos() {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: "listings/", limit: 1000, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

const blobs = await allPhotos();
let done = 0;
for (const blob of blobs) {
  if (copied.has(blob.pathname)) continue;
  const res = await fetch(blob.url);
  if (!res.ok) throw new Error(`download failed ${res.status}: ${blob.pathname}`);
  const file = path.join(dir, path.basename(blob.pathname));
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  const type = res.headers.get("content-type") ?? "application/octet-stream";
  // Quoted: the shell would split a path with spaces (e.g. "C:\Users\Nadav Payne")
  const q = (v) => `"${v}"`;
  const put = spawnSync("npx", ["wrangler", "r2", "object", "put", q(`ownit-photos/${blob.pathname}`), "--file", q(file), "--content-type", q(type), "--remote"], { shell: true, encoding: "utf8" });
  if (put.status !== 0) throw new Error(`R2 upload failed: ${blob.pathname}\n${put.stderr}`);
  copied.add(blob.pathname);
  writeFileSync(stateFile, JSON.stringify([...copied]));
  done++;
}
console.log(`photos in Vercel Blob: ${blobs.length}, copied now: ${done}, total in R2: ${copied.size}`);
