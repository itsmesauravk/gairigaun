import { defaultWebsiteConfig } from "./website";
import type { WebsiteFeatures } from "@/lib/site-config/types";
import { hasAnyPermission } from "@/lib/auth/permissions";

export type ClientFeatures = WebsiteFeatures;

export type AdminIconName =
  | "dashboard"
  | "calendar"
  | "calendarRange"
  | "villa"
  | "package"
  | "content"
  | "team"
  | "settings"
  | "gallery"
  | "journal"
  | "reviews"
  | "search"
  | "bell"
  | "menu"
  | "close"
  | "chevronDown"
  | "chevronRight"
  | "logout"
  | "plus"
  | "edit"
  | "trash"
  | "eye"
  | "external"
  | "shield"
  | "check"
  | "clock"
  | "trending"
  | "wallet"
  | "inbox"
  | "filter"
  | "download"
  | "arrowUpRight"
  | "users"
  | "mail"
  | "phone"
  | "pin"
  | "mapPin"
  | "image"
  | "sparkles"
  | "leaf"
  | "more"
  | "home"
  | "lock"
  | "palette"
  | "globe"
  | "star"
  | "send"
  | "upload"
  | "refresh"
  | "user";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: AdminIconName;
  description: string;
  /** Hide the item when the active client disables the matching site feature. */
  feature?: keyof ClientFeatures;
  /** Restrict the item to specific roles. Omit to show it to every admin. */
  roles?: readonly string[];
  /** Show the item only when the user has at least one of these permissions. */
  anyPermissions?: readonly string[];
  /** Show a live-ish badge from data fetched when the admin workspace loads. */
  badge?: "unreadEnquiries" | "pendingBookings";
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

export const adminNavigation: AdminNavGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: "/admin",
        icon: "dashboard",
        description: "Workspace summary and recent activity",
        anyPermissions: ["bookings.view"],
      },
      {
        label: "Bookings",
        href: "/admin/bookings",
        icon: "calendar",
        description: "Stay, package and event bookings",
        badge: "pendingBookings",
        anyPermissions: ["bookings.view"],
      },
      {
        label: "Enquiries",
        href: "/admin/enquiries",
        icon: "inbox",
        description: "Event enquiries awaiting a response",
        badge: "unreadEnquiries",
        anyPermissions: ["bookings.view"],
      },
      {
        label: "Calendar",
        href: "/admin/calendar",
        icon: "calendarRange",
        description: "Bookings, enquiries and requested dates on a calendar",
        anyPermissions: ["bookings.view"],
      },
    ],
  },
  {
    label: "Manage",
    items: [
      {
        label: "Villas",
        href: "/admin/villas",
        icon: "villa",
        description: "Rooms, rates and availability",
        feature: "villas",
        anyPermissions: ["villas.view"],
      },
      {
        label: "Packages",
        href: "/admin/packages",
        icon: "package",
        description: "Offers shown on the client site",
        feature: "packages",
        anyPermissions: ["packages.view"],
      },
      {
        label: "Content",
        href: "/admin/content",
        icon: "content",
        description: "Sections, gallery, journal and reviews",
        anyPermissions: [
          "content.view",
          "content.publish",
          "content.events.view",
          "content.gallery.view",
          "content.journal.view",
          "content.reviews.view",
          "content.newsletter.view",
          "settings.view",
        ],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        label: "Team & roles",
        href: "/admin/team",
        icon: "team",
        description: "Admin accounts, roles and permissions",
        anyPermissions: ["team.view"],
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: "settings",
        description: "Client profile, branding and notifications",
        anyPermissions: ["settings.view"],
      },
    ],
  },
];

/** Profile is opened from the user card at the bottom of the sidebar. */
export const adminProfileNavItem: AdminNavItem = {
  label: "Profile",
  href: "/admin/profile",
  icon: "user",
  description: "Your admin account and password",
};

export function getAdminNavigation(
  roles: readonly string[],
  features: WebsiteFeatures = defaultWebsiteConfig.features,
  permissions: readonly string[] = [],
): AdminNavGroup[] {
  const user = { roles, permissions };
  return adminNavigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.feature && !features[item.feature]) return false;
        if (item.roles && !item.roles.some((role) => roles.includes(role))) {
          return false;
        }
        if (
          item.anyPermissions &&
          !hasAnyPermission(user, item.anyPermissions)
        ) {
          return false;
        }
        return true;
      }),
    }))
    .filter((group) => group.items.length > 0);
}

export function canAccessAdminNavItem(
  user: { roles?: readonly string[]; permissions?: readonly string[] },
  item: AdminNavItem,
  features: WebsiteFeatures = defaultWebsiteConfig.features,
): boolean {
  if (item.feature && !features[item.feature]) return false;
  if (item.roles && !item.roles.some((role) => user.roles?.includes(role))) {
    return false;
  }
  if (item.anyPermissions) {
    return hasAnyPermission(user, item.anyPermissions);
  }
  return true;
}

/** First admin page a user is allowed to open (used after login/forbidden). */
export function getAdminLandingPath(
  user: { roles?: readonly string[]; permissions?: readonly string[] },
  features: WebsiteFeatures = defaultWebsiteConfig.features,
): string {
  const groups = getAdminNavigation(
    user.roles ?? [],
    features,
    user.permissions ?? [],
  );
  const first = groups
    .flatMap((group) => group.items)
    .find((item) => item.href !== "/admin");
  return first?.href ?? "/admin/profile";
}

export function canAccessAdminPath(
  user: { roles?: readonly string[]; permissions?: readonly string[] },
  pathname: string,
  features: WebsiteFeatures = defaultWebsiteConfig.features,
): boolean {
  if (pathname === "/admin/profile") return true;
  const item = findAdminNavItem(pathname);
  if (!item) return true;
  if (item.href === "/admin") {
    return canAccessAdminNavItem(user, item, features);
  }
  return canAccessAdminNavItem(user, item, features) &&
    (item.href === pathname || pathname.startsWith(`${item.href}/`));
}

export function findAdminNavItem(pathname: string): AdminNavItem | undefined {
  if (pathname === adminProfileNavItem.href) return adminProfileNavItem;
  const items = adminNavigation.flatMap((group) => group.items);
  return (
    items.find((item) => item.href === pathname) ??
    items
      .filter((item) => item.href !== "/admin")
      .find((item) => pathname.startsWith(`${item.href}/`))
  );
}
