import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdminPage } from "@/lib/adminGuard";

export const metadata = { title: "ניהול", robots: { index: false } };

// Shared admin chrome. Each admin page and every admin action still checks the
// role itself — this check only keeps the nav from showing to non-admins.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();

  const newLeads = await prisma.lead.count({ where: { status: "NEW" } });

  return (
    <div>
      <AdminNav newLeads={newLeads} />
      {children}
    </div>
  );
}
