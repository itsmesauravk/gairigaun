import { redirect } from "next/navigation";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { getAdminLandingPath } from "@/config/admin";
import { hasPermission } from "@/lib/auth/permissions";
import { requireAdminUser } from "@/lib/auth/session";

export const instant = false;

export default async function AdminOverviewPage() {
  const user = await requireAdminUser();
  if (!hasPermission(user, "bookings.view")) {
    redirect(getAdminLandingPath(user));
  }
  return <AdminOverview user={user} />;
}
