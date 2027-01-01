import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["bookings.view"] as const;

export default function AdminEnquiriesPage() {
  usePageTitle("Enquiries");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Workspace"
        title="Enquiries"
        description="Review and respond to event enquiries submitted from the client site."
      />
      <AdminBookingsView lockedSection="enquiries" currentUser={user} />
    </div>
  );
}
