import { AdminShell } from "@/components/shared/admin-shell";
import { PageGuard } from "@/components/shared/page-guard";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      <PageGuard>{children}</PageGuard>
    </AdminShell>
  );
}
