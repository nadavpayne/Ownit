"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { runBusinessHealthCheck } from "@/lib/healthCheck";

/** "Run now" on /admin/health: checks the site this request came in on. */
export async function runHealthCheckNow(): Promise<void> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return;

  const h = await headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  await runBusinessHealthCheck({ baseUrl: `${proto}://${host}`, trigger: "manual" });
  revalidatePath("/admin/health");
}
