import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPackagesView } from "@/components/admin/AdminPackagesView";
import { requireAdminPagePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Packages",
};

export const instant = false;

export default async function AdminPackagesPage() {
  const user = await requireAdminPagePermission(["packages.view"]);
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
