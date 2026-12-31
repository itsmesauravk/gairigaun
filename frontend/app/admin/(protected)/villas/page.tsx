import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminVillasView } from "@/components/admin/AdminVillasView";
import { requireAdminPagePermission } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Villas",
};

export const instant = false;

export default async function AdminVillasPage() {
  const user = await requireAdminPagePermission(["villas.view"]);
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
