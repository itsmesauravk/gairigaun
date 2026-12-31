export const ACCESS_COOKIE = "gairigaun_access";
export const REFRESH_COOKIE = "gairigaun_refresh";
export const ADMIN_USER_HEADER = "x-gairigaun-admin-user";

export const ADMIN_ROLES = ["super_admin", "admin"] as const;

/**
 * Any workspace role other than the public "user" role can enter the admin
 * app. Custom roles (for example a journal-only role) are authorized by their
 * assigned permissions on the backend and by the sidebar/page guards.
 */
export function isAdminUser(
  user: { roles?: string[] } | null | undefined,
): boolean {
  const roles = user?.roles;
  if (!roles?.length) return false;
  return roles.some((role) => role !== "user");
}

/** Only allow relative redirects back into the admin area. */
export function safeAdminRedirect(
  value: string | null | undefined,
  fallback = "/admin",
): string {
  if (!value) return fallback;
  if (!value.startsWith("/admin")) return fallback;
  if (value.startsWith("//") || value.includes("\\")) return fallback;
  if (
    value === "/admin/login" ||
    value.startsWith("/admin/login?") ||
    value.startsWith("/admin/login/")
  ) {
    return fallback;
  }
  return value;
}
