import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminUser } from "@/lib/auth/session";

// Auth gating happens before the shell is flushed, so redirects are real
// HTTP redirects rather than streamed in after a loading shell.
export const instant = false;

export default async function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAdminUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
