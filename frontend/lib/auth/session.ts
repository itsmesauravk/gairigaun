import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthUser } from "./backend";
import { ADMIN_USER_HEADER, isAdminUser } from "./constants";
import { hasAnyPermission } from "./permissions";
import { getAdminLandingPath } from "@/config/admin";

/**
 * Reads the admin user verified by proxy.ts. The proxy overwrites this header
 * on every protected request, so client-supplied values cannot spoof a user.
 */
export const requireAdminUser = cache(async (): Promise<AuthUser> => {
  const requestHeaders = await headers();
  const raw = requestHeaders.get(ADMIN_USER_HEADER);
  if (!raw) {
    redirect("/api/auth/logout?reason=expired");
  }

  let user: AuthUser;
  try {
    user = JSON.parse(decodeURIComponent(raw)) as AuthUser;
  } catch {
    redirect("/api/auth/logout?reason=expired");
  }

  if (!user?.id || !Array.isArray(user.roles) || !isAdminUser(user)) {
    redirect("/api/auth/logout?reason=forbidden");
  }

  return user;
});

/**
 * Server-side guard for admin pages. Users without any of the required
 * permissions are redirected to the first page they can access.
 */
export const requireAdminPagePermission = cache(
  async (required: readonly string[]): Promise<AuthUser> => {
    const user = await requireAdminUser();
    if (!hasAnyPermission(user, required)) {
      redirect(getAdminLandingPath(user));
    }
    return user;
  },
);
