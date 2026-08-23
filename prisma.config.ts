import "dotenv/config";
import path from "node:path";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  // Migrations run against Neon's direct (unpooled) connection.
  // The app itself connects at runtime via the driver adapter in src/lib/prisma.ts (pooled DATABASE_URL).
  datasource: {
    url: env("DIRECT_URL"),
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
