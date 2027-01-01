import { AdminOverview } from "@/components/admin/AdminOverview";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const overviewPermissions = ["bookings.view"] as const;

export default function AdminOverviewPage() {
  usePageTitle("Admin");
  const user = useRequireAdminPermission(overviewPermissions);
  if (!user) return null;
  return <AdminOverview user={user} />;
}
