import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminSettingsView } from "@/components/admin/AdminSettingsView";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["settings.view"] as const;

export default function AdminSettingsPage() {
  usePageTitle("Settings");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Settings"
        description="Client profile, branding and notification preferences for the admin workspace."
      />
      <AdminSettingsView currentUser={user} />
    </div>
  );
}
