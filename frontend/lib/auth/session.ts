import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthUser } from "./backend";
import { ADMIN_USER_HEADER, isAdminUser } from "./constants";

/**
 * Reads the admin user verified by proxy.ts. The proxy overwrites this header
 * on every protected request, so client-supplied values cannot spoof a user.
 */
export const requireAdminUser = cache(async (): Promise<AuthUser> => {
  const requestHeaders = await headers();
  const raw = requestHeaders.get(ADMIN_USER_HEADER);
  if (!raw) {
    redirect("/admin/login");
  }

  let user: AuthUser;
  try {
    user = JSON.parse(decodeURIComponent(raw)) as AuthUser;
  } catch {
    redirect("/admin/login");
  }

  if (!user?.id || !Array.isArray(user.roles) || !isAdminUser(user)) {
    redirect("/admin/login");
  }

  return user;
});
