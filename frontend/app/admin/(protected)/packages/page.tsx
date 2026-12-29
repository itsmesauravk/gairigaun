import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPackagesView } from "@/components/admin/AdminPackagesView";

export const metadata: Metadata = {
  title: "Packages",
};

export const instant = false;

export default function AdminPackagesPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Manage"
        title="Packages"
        description="Curate the offers shown on the client site. Toggle visibility, edit pricing and update inclusions."
      />
      <AdminPackagesView />
    </div>
  );
}
