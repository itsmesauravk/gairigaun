import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminProfileView } from "@/components/admin/AdminProfileView";
import { requireAdminUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

export default async function AdminProfilePage() {
  const user = await requireAdminUser();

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
