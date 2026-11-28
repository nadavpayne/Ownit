import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

/** A new client with its own connection pool. */
function createClient(): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
}

const isWorkers = globalThis.navigator?.userAgent === "Cloudflare-Workers";

// Workers can't reuse a connection opened by an earlier request (its I/O hangs), so on Cloudflare each
// request gets its own client, keyed by the request's ExecutionContext. Node keeps one shared client.
const perRequest = new WeakMap<object, PrismaClient>();
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

/** The client for the current request (Workers) or the shared one (Node). */
function currentClient(): PrismaClient {
  if (isWorkers) {
    const { ctx } = getCloudflareContext();
    let client = perRequest.get(ctx);
    if (!client) perRequest.set(ctx, (client = createClient()));
    return client;
  }
  return (globalForPrisma.prisma ??= createClient());
}

/** Use like a PrismaClient; every property is read from the current request's client. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const client = currentClient();
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
