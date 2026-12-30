import { defaultWebsiteConfig } from "./website";
import type { WebsiteFeatures } from "@/lib/site-config/types";

export type ClientFeatures = WebsiteFeatures;

export type AdminIconName =
  | "dashboard"
  | "calendar"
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
  | "refresh";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: AdminIconName;
  description: string;
  /** Hide the item when the active client disables the matching site feature. */
  feature?: keyof ClientFeatures;
  /** Restrict the item to specific roles. Omit to show it to every admin. */
  roles?: readonly string[];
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
      },
      {
        label: "Bookings",
        href: "/admin/bookings",
        icon: "calendar",
        description: "Stay, package and event enquiries",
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
      },
      {
        label: "Packages",
        href: "/admin/packages",
        icon: "package",
        description: "Offers shown on the client site",
        feature: "packages",
      },
      {
        label: "Content",
        href: "/admin/content",
        icon: "content",
        description: "Sections, gallery, journal and reviews",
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
      },
      {
        label: "2FA security",
        href: "/admin/2fa",
        icon: "shield",
        description: "Two-factor authentication and backup codes",
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: "settings",
        description: "Client profile, branding and notifications",
      },
    ],
  },
];

export function getAdminNavigation(
  roles: readonly string[],
  features: WebsiteFeatures = defaultWebsiteConfig.features,
): AdminNavGroup[] {
  return adminNavigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.feature && !features[item.feature]) return false;
        if (item.roles && !item.roles.some((role) => roles.includes(role))) {
          return false;
        }
        return true;
      }),
    }))
    .filter((group) => group.items.length > 0);
}

export function findAdminNavItem(pathname: string): AdminNavItem | undefined {
  const items = adminNavigation.flatMap((group) => group.items);
  return (
    items.find((item) => item.href === pathname) ??
    items
      .filter((item) => item.href !== "/admin")
      .find((item) => pathname.startsWith(`${item.href}/`))
  );
}
