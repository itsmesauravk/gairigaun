import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTeamView } from "@/components/admin/AdminTeamView";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["team.view"] as const;

export default function AdminTeamPage() {
  usePageTitle("Team & roles");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Team & roles"
        description="Manage admin accounts, assign roles and review the permission matrix."
      />
      <AdminTeamView currentUser={user} />
    </div>
  );
}
