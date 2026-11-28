// Runs after `prisma generate` (postinstall / prebuild). The Cloudflare-runtime Prisma client loads its
// query engine with `import("…wasm?module")`, which only Workers understand. Next also runs the same
// server code in Node while pre-rendering pages at build time, so this patch keeps the module import on
// Workers and compiles the .wasm file from disk everywhere else.
import { readFileSync, writeFileSync } from "node:fs";

const file = "src/generated/prisma/internal/class.ts";
const original = `    const { default: module } = await import("./query_compiler_fast_bg.wasm?module")
    return module`;
const patched = `    if (globalThis.navigator?.userAgent === "Cloudflare-Workers") {
      const { default: module } = await import("./query_compiler_fast_bg.wasm?module")
      return module
    }
    // Node (next build / next dev): compile the engine from disk
    const { readFile } = await import("node:fs/promises")
    return new WebAssembly.Module(await readFile(process.cwd() + "/src/generated/prisma/internal/query_compiler_fast_bg.wasm"))`;

const src = readFileSync(file, "utf8");
if (src.includes(patched)) process.exit(0);
if (!src.includes(original)) throw new Error(`patch-prisma-wasm: engine import not found in ${file} (Prisma changed? update this script)`);
writeFileSync(file, src.replace(original, patched));
console.log("patch-prisma-wasm: patched", file);
