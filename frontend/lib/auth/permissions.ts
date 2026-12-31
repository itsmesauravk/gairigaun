export type PermissionHolder = {
  roles?: readonly string[];
  permissions?: readonly string[];
};

export function isSuperAdmin(user: PermissionHolder | null | undefined): boolean {
  return Boolean(user?.roles?.includes("super_admin"));
}

/**
 * Mirrors the backend PermissionsGuard:
 * - super_admin always passes
 * - exact permission match (or "*")
 * - content.view/content.publish are umbrella permissions for granular
 *   content.* view/mutation permissions
 * - any action on a resource implies view for that resource, so a role with
 *   content.journal.create can open and list the Journal tab.
 */
export function hasPermission(
  user: PermissionHolder | null | undefined,
  required: string,
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  const permissions = user.permissions ?? [];
  if (permissions.includes("*") || permissions.includes(required)) return true;

  if (required.startsWith("content.")) {
    if (
      required.endsWith(".view") &&
      (permissions.includes("content.view") ||
        permissions.includes("content.publish"))
    ) {
      return true;
    }
    if (!required.endsWith(".view") && permissions.includes("content.publish")) {
      return true;
    }
  }

  if (required.endsWith(".view")) {
    const prefix = `${required.slice(0, -".view".length)}.`;
    if (permissions.some((entry) => entry.startsWith(prefix))) return true;
  }

  return false;
}

export function hasAnyPermission(
  user: PermissionHolder | null | undefined,
  required: readonly string[],
): boolean {
  if (required.length === 0) return true;
  return required.some((permission) => hasPermission(user, permission));
}
