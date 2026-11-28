import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

// Next.js on Cloudflare Workers (OpenNext). Rendered pages are cached in R2, revalidatePath/Tag is
// tracked in D1, and time-based revalidation (`revalidate = …`) runs through a Durable Object queue.
const config = defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: d1NextTagCache,
  queue: doQueue,
});

// Webpack, not Turbopack: Turbopack loads Prisma's .wasm engine from disk at runtime (not allowed on
// Workers) and traces every engine file into the bundle (over the 64 MiB limit).
config.buildCommand = "npm run build -- --webpack";

export default config;
