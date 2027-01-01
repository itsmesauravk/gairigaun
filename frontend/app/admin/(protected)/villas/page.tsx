import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminVillasView } from "@/components/admin/AdminVillasView";
import { usePageTitle } from "@/components/site/WebsiteConfigProvider";
import { useRequireAdminPermission } from "@/lib/auth/session";

const permissions = ["villas.view"] as const;

export default function AdminVillasPage() {
  usePageTitle("Villas");
  const user = useRequireAdminPermission(permissions);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manage"
        title="Villas"
        description="Manage rooms, nightly rates and what guests see on the client site."
      />
      <AdminVillasView currentUser={user} />
    </div>
  );
}
