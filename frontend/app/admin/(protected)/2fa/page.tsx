import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminSecurityView } from "@/components/admin/AdminSecurityView";

export const metadata: Metadata = {
  title: "2FA security",
};

export const instant = false;

export default function AdminTwoFactorPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="2FA security"
        description="Preview the two-factor authentication setup for admin accounts. This flow is currently a dummy placeholder."
      />
      <AdminSecurityView />
    </div>
  );
}
