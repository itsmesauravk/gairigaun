import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTeamView } from "@/components/admin/AdminTeamView";
import { requireAdminPagePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Team & roles",
};

export const instant = false;

export default async function AdminTeamPage() {
  const user = await requireAdminPagePermission(["team.view"]);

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
