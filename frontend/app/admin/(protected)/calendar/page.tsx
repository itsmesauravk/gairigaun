import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["bookings.view"] as const;

export default function AdminCalendarPage() {
  usePageTitle("Calendar");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Workspace"
        title="Calendar"
        description="View requested stays, packages and event enquiries across a color-coded calendar."
      />
      <AdminBookingsView lockedSection="calendar" currentUser={user} />
    </div>
  );
}
