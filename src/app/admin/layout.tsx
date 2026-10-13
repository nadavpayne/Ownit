import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/admin/AdminNav";

// Shared admin chrome. Each admin page and every admin action still checks the
// role itself — this check only keeps the nav from showing to non-admins.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();

  const newLeads = await prisma.lead.count({ where: { status: "NEW" } });

  return (
    <div>
      <AdminNav newLeads={newLeads} />
      {children}
    </div>
  );
}
