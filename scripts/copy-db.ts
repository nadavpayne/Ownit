// Copies every table into an EMPTY database that already has the schema (prisma migrate deploy).
// Source: another database (SOURCE_DATABASE_URL) or a daily backup file (backups/db-*.json.gz, lib/backup.ts).
// Target: DATABASE_URL from the env file given in DOTENV_CONFIG_PATH.
// Usage: DOTENV_CONFIG_PATH=<target env> [SOURCE_DATABASE_URL=...] npx tsx scripts/copy-db.ts [<backup.json.gz>]
import "dotenv/config";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { prisma } from "../src/lib/prisma";

type Delegate = { count: () => Promise<number>; findMany: () => Promise<Record<string, unknown>[]>; createMany: (a: { data: unknown[] }) => Promise<{ count: number }> };
const delegateOf = (client: unknown, model: string) => (client as Record<string, Delegate>)[model.charAt(0).toLowerCase() + model.slice(1)];
const delegate = (model: string) => delegateOf(prisma, model);

/** Every table of the source: read live from SOURCE_DATABASE_URL, or from a backup file. */
async function readSource(file?: string): Promise<Record<string, Record<string, unknown>[]>> {
  const url = process.env.SOURCE_DATABASE_URL;
  if (url) {
    const source = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
    try {
      const tables: Record<string, Record<string, unknown>[]> = {};
      for (const model of Object.values(Prisma.ModelName)) tables[model] = await delegateOf(source, model).findMany();
      console.log("source: database");
      return tables;
    } finally {
      await source.$disconnect();
    }
  }
  if (!file) throw new Error("set SOURCE_DATABASE_URL or pass a backup file");
  const backup = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as { createdAt: string; tables: Record<string, Record<string, unknown>[]> };
  console.log("source: backup from", backup.createdAt);
  return backup.tables;
}

/** Optional Json columns: a backed-up null must go back as a database NULL. */
const NULLABLE_JSON: Record<string, string[]> = { Lead: ["quizResult"] };

/** Backup rows ready for createMany: optional Json nulls become Prisma.DbNull. */
function prepare(model: string, rows: Record<string, unknown>[]) {
  const json = NULLABLE_JSON[model] ?? [];
  return rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v === null && json.includes(k) ? Prisma.DbNull : v])));
}

async function main() {
  const tables = await readSource(process.argv[2]);
  if (process.env.SOURCE_DATABASE_URL === process.env.DATABASE_URL) throw new Error("source and target are the same database");

  // Never on top of existing data: a second run would duplicate or clash
  for (const model of Object.keys(tables)) {
    if ((await delegate(model).count()) > 0) throw new Error(`target is not empty (${model}); aborting`);
  }

  // Parents before children: a table whose parent rows aren't in yet fails on its foreign key
  // (one INSERT per table, so nothing is half-written) and waits for the next pass
  let pending = Object.keys(tables);
  while (pending.length) {
    const waiting: string[] = [];
    for (const model of pending) {
      const rows = tables[model];
      try {
        const { count } = rows.length ? await delegate(model).createMany({ data: prepare(model, rows) }) : { count: 0 };
        console.log(`${model}: ${count}/${rows.length}`);
      } catch (e) {
        if ((e as { code?: string }).code !== "P2003") throw e;
        waiting.push(model);
      }
    }
    if (waiting.length === pending.length) throw new Error(`foreign keys never resolve: ${waiting.join(", ")}`);
    pending = waiting;
  }

  // listingNumber is autoincrement: continue after the restored numbers
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"Business"', 'listingNumber'), COALESCE((SELECT MAX("listingNumber") FROM "Business"), 1))`
  );
  // Check: every table has the same number of rows as the source
  for (const model of Object.keys(tables)) {
    const n = await delegate(model).count();
    if (n !== tables[model].length) throw new Error(`row count mismatch in ${model}: ${n} vs ${tables[model].length}`);
  }
  console.log("done, all row counts match");
}

main().finally(() => prisma.$disconnect());
