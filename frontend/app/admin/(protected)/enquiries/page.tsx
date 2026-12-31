import type { Metadata } from "next";
import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { requireAdminPagePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Enquiries",
};

export const instant = false;

export default async function AdminEnquiriesPage() {
  const user = await requireAdminPagePermission(["bookings.view"]);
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
