import type { Metadata } from "next";
import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { requireAdminPagePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Bookings",
};

export const instant = false;

export default async function AdminBookingsPage() {
  const user = await requireAdminPagePermission(["bookings.view"]);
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
