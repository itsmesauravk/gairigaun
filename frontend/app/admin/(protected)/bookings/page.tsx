import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["bookings.view"] as const;

export default function AdminBookingsPage() {
  usePageTitle("Bookings");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Workspace"
        title="Bookings"
        description="Review stay, package and event bookings and recorded payments."
      />
      <AdminBookingsView currentUser={user} />
    </div>
  );
}
