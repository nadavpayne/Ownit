import { auth } from "@/lib/auth";
import { getUsers, USER_ROLE_LABELS } from "@/lib/userQueries";

/** Quotes a CSV cell, and defuses values Excel would run as a formula (=, +, -, @). */
function cell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const date = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeZone: "Asia/Jerusalem" }).format(d) : "";

// The users list as CSV (same filters as /admin/users). Admin only.
export async function GET(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return new Response("Not found", { status: 404 });

  const params = new URL(request.url).searchParams;
  const users = await getUsers({ role: params.get("role") ?? "", q: params.get("q")?.trim() ?? "" });

  const header = ["שם", "אימייל", "טלפון", "נרשם כ", "תאריך הצטרפות", "מייל אומת", "עסקים שפרסם", "ממתינים לאישור", "פניות על עסקים", "חיפושי עסק החלומות", "מועדפים"];
  const rows = users.map((u) => [
    u.fullName,
    u.email,
    u.phone ?? "",
    USER_ROLE_LABELS[u.role],
    date(u.createdAt),
    u.emailVerifiedAt ? "כן" : "לא",
    u.listings.total,
    u.listings.pending,
    u.inquiries,
    u.savedSearches,
    u.favorites,
  ]);

  // BOM so Excel opens the Hebrew correctly
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ownit-users.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
