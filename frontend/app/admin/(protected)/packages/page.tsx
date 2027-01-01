import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPackagesView } from "@/components/admin/AdminPackagesView";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["packages.view"] as const;

export default function AdminPackagesPage() {
  usePageTitle("Packages");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manage"
        title="Packages"
        description="Curate the offers shown on the client site. Toggle visibility, edit pricing and update inclusions."
      />
      <AdminPackagesView currentUser={user} />
    </div>
  );
}
