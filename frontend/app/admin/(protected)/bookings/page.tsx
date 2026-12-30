import type { Metadata } from "next";
import { AdminBookingsView } from "@/components/admin/AdminBookingsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export const metadata: Metadata = {
  title: "Bookings",
};

export const instant = false;

export default function AdminBookingsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Workspace"
        title="Bookings"
        description="Review stay, package and event bookings, event enquiries and recorded payments."
      />
      <AdminBookingsView />
    </div>
  );
}
