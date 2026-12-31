import type { Metadata } from "next";
import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { requireAdminPagePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Calendar",
};

export const instant = false;

export default async function AdminCalendarPage() {
  const user = await requireAdminPagePermission(["bookings.view"]);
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
