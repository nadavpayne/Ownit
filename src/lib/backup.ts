import { gzipSync } from "node:zlib";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { bucket } from "@/lib/r2";

// Daily database backup (the /api/cron/backup cron, triggered by the Worker's scheduled handler,
// see worker.ts): every table as JSON, gzipped, into the PRIVATE DOCUMENTS R2 bucket under
// backups/. Kept for RETENTION_DAYS. A second line of defence next to the database host's own
// restore: it survives the database itself being deleted, and scripts/copy-db.ts can load it into
// an empty database.
//
// Contents include personal data and password hashes, which is why it only ever goes to the
// private bucket.

const PREFIX = "backups/";
const RETENTION_DAYS = 30;

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

type Delegate = { findMany: () => Promise<unknown[]> };

/** Saves today's backup of every table and prunes old ones; returns its key, size and row counts. */
export async function createDatabaseBackup(): Promise<{ key: string; bytes: number; rows: Record<string, number> }> {
  const tables: Record<string, unknown[]> = {};
  for (const model of Object.values(Prisma.ModelName)) {
    const delegate = (prisma as unknown as Record<string, Delegate>)[lowerFirst(model)];
    tables[model] = await delegate.findMany();
  }

  const rows = Object.fromEntries(Object.entries(tables).map(([name, list]) => [name, list.length]));
  const payload = { createdAt: new Date().toISOString(), rows, tables };
  // Decimal and Date serialize through their own toJSON (string / ISO date)
  const gz = gzipSync(JSON.stringify(payload));
  const key = `${PREFIX}db-${payload.createdAt.slice(0, 10)}.json.gz`;

  const documents = await bucket("DOCUMENTS");
  await documents.put(key, gz, { httpMetadata: { contentType: "application/gzip" } });
  await pruneOldBackups();

  return { key, bytes: gz.length, rows };
}

/** Deletes backups older than RETENTION_DAYS. */
async function pruneOldBackups(): Promise<void> {
  const documents = await bucket("DOCUMENTS");
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const { objects } = await documents.list({ prefix: PREFIX, limit: 1000 });
  const old = objects.filter((o) => new Date(o.uploaded).getTime() < cutoff).map((o) => o.key);
  if (old.length > 0) await documents.delete(old);
}
