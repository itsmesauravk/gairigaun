import { AdminOverview } from "@/components/admin/AdminOverview";
import { requireAdminUser } from "@/lib/auth/session";

export const instant = false;

export default async function AdminOverviewPage() {
  const user = await requireAdminUser();
  return <AdminOverview user={user} />;
}
