import { isAdmin } from "@/core/auth";
import { AdminLogin } from "@/modules/admin/AdminLogin";
import { AdminDesk } from "@/modules/crm/AdminDesk";
import { listThreads } from "@/modules/crm/repo";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) return <AdminLogin />;
  const listed = listThreads();
  return <AdminDesk threads={listed.threads} truncated={listed.truncated} />;
}
