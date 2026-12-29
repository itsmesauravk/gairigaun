export const ACCESS_COOKIE = "gairigaun_access";
export const REFRESH_COOKIE = "gairigaun_refresh";
export const ADMIN_USER_HEADER = "x-gairigaun-admin-user";

export const ADMIN_ROLES = ["super_admin", "admin"] as const;

export function isAdminUser(
  user: { roles?: string[] } | null | undefined,
): boolean {
  const roles = user?.roles;
  if (!roles) return false;
  return ADMIN_ROLES.some((role) => roles.includes(role));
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
