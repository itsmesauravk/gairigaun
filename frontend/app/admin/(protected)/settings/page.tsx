import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminSettingsView } from "@/components/admin/AdminSettingsView";

export const metadata: Metadata = {
  title: "Settings",
};

export const instant = false;

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Settings"
        description="Client profile, branding and notification preferences for the admin workspace."
      />
      <AdminSettingsView />
    </div>
  );
}
