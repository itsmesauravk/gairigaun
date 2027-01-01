import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminProfileView } from "@/components/admin/AdminProfileView";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useAdminSession } from "@/lib/auth/session";

export default function AdminProfilePage() {
  usePageTitle("Profile");
  const { user } = useAdminSession();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Account"
        title="Profile"
        description="Review your admin account details, update your display name or change your password."
      />
      <AdminProfileView user={user} />
    </div>
  );
}
