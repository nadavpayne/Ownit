import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { del, list, put } from "@vercel/blob";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { privateBlobToken } from "@/lib/blobConfig";

// Daily database backup (the /api/cron/backup cron, see vercel.json): every table
// as JSON, gzipped, into the PRIVATE Blob store under backups/. Kept for
// RETENTION_DAYS. This is a second line of defence next to the database host's own
// point-in-time restore: it survives the database itself being deleted, and a
// single table or row can be pulled out of it by hand.
//
// Contents include personal data and password hashes, which is why it only
// ever goes to the private store. Local development writes to private-uploads/.

const PREFIX = "backups/";
const RETENTION_DAYS = 30;
const LOCAL_DIR = path.join(process.cwd(), "private-uploads", "backups");

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

type Delegate = { findMany: () => Promise<unknown[]> };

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

  const token = privateBlobToken();
  if (token) {
    await put(key, gz, { access: "private", token, contentType: "application/gzip", allowOverwrite: true });
    await pruneOldBackups(token);
  } else {
    await mkdir(LOCAL_DIR, { recursive: true });
    await writeFile(path.join(LOCAL_DIR, path.basename(key)), gz);
  }

  return { key, bytes: gz.length, rows };
}

async function pruneOldBackups(token: string): Promise<void> {
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const { blobs } = await list({ prefix: PREFIX, token, limit: 1000 });
  const old = blobs.filter((b) => new Date(b.uploadedAt).getTime() < cutoff).map((b) => b.url);
  if (old.length > 0) await del(old, { token });
}
