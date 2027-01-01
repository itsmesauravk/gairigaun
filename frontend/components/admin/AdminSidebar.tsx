"use client";

import Link from "@/components/ui/AppLink";
import { activeClient } from "@/config/client";
import { getAdminNavigation } from "@/config/admin";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import type { AuthUser } from "@/lib/auth/backend";
import { cn } from "@/lib/cn";
import { AdminAvatar } from "./AdminAvatar";
import { AdminBrand } from "./AdminBrand";
import { AdminIcon } from "./AdminIcon";
import { LogoutButton } from "./LogoutButton";

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

type AdminSidebarProps = {
  user: AuthUser;
  pathname: string;
  pendingBookings?: number;
  pendingEnquiries?: number;
  onNavigate?: () => void;
  onClose?: () => void;
  className?: string;
};

export function AdminSidebar({
  user,
  pathname,
  pendingBookings = 0,
  pendingEnquiries = 0,
  onNavigate,
  onClose,
  className,
}: AdminSidebarProps) {
  const website = useWebsiteConfig();
  const groups = getAdminNavigation(
    user.roles,
    website.features,
    user.permissions,
  );
  const isSuperAdmin = user.roles.includes("super_admin");
  const roleLabel = isSuperAdmin
    ? "Super admin"
    : (user.roles[0] ?? "member")
        .split("_")
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-outline-variant/60 bg-surface-lowest",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-6 pb-4">
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-label={`${website.shortName} admin dashboard`}
          className="inline-flex"
        >
          <AdminBrand priority className="h-20 w-auto" />
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-xs p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface lg:hidden"
          >
            <AdminIcon name="close" className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="px-5 pb-5">
        <div className="flex items-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-low px-3 py-2">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary" />
          <span className="type-label-sm uppercase text-on-surface-variant">
            {activeClient.admin.workspaceLabel}
          </span>
        </div>
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-3 pb-4"
      >
        {groups.map((group) => (
          <div key={group.label} className="pt-3 first:pt-0">
            <p className="type-label-sm px-3 pb-2 uppercase text-outline">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActivePath(pathname, item.href);
                const unread =
                  item.badge === "pendingBookings"
                    ? pendingBookings
                    : item.badge === "unreadEnquiries"
                      ? pendingEnquiries
                      : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xs px-3 py-2.5 transition-colors duration-150",
                        active
                          ? "bg-primary text-on-primary shadow-soft"
                          : "text-on-surface-variant hover:bg-surface-low hover:text-on-surface",
                      )}
                    >
                      <AdminIcon
                        name={item.icon}
                        className={cn(
                          "h-4.5 w-4.5 shrink-0",
                          active ? "text-on-primary" : "text-outline",
                        )}
                      />
                      <span className="type-label-md uppercase tracking-[0.08em]">
                        {item.label}
                      </span>
                      {unread > 0 ? (
                        <span
                          aria-label={`${unread} unread`}
                          className={cn(
                            "type-label-sm ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 tabular-nums",
                            active
                              ? "bg-on-primary text-primary"
                              : "bg-secondary text-on-secondary",
                          )}
                        >
                          {unread > 99 ? "99+" : unread}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-outline-variant/60 p-4">
        <Link
          href="/"
          target="_blank"
          rel="noreferrer"
          onClick={onNavigate}
          className="flex items-center justify-between gap-3 rounded-xs border border-outline-variant/60 bg-surface-low px-3 py-2.5 text-on-surface transition-colors hover:border-primary/40 hover:text-primary"
        >
          <span className="flex items-center gap-2.5">
            <AdminIcon name="globe" className="h-4 w-4 text-outline" />
            <span className="type-label-sm uppercase">View client site</span>
          </span>
          <AdminIcon name="arrowUpRight" className="h-4 w-4" />
        </Link>

        <div className="flex items-center gap-1.5 rounded-xs border border-outline-variant/60 bg-surface-low p-1.5 pr-2 transition-colors focus-within:border-primary/50 hover:border-primary/40">
          <Link
            href="/admin/profile"
            onClick={onNavigate}
            aria-label="Open profile"
            className="group flex min-w-0 flex-1 items-center gap-3 rounded-xs p-1.5 transition-colors hover:bg-surface-container/70"
          >
            <AdminAvatar
              name={user.displayName}
              size="md"
              tone={isSuperAdmin ? "secondary" : "primary"}
            />
            <span className="min-w-0 flex-1">
              <span className="type-label-md block truncate text-on-surface group-hover:text-primary">
                {user.displayName}
              </span>
              <span className="type-body-sm block truncate text-on-surface-variant">
                {roleLabel}
              </span>
            </span>
            <AdminIcon
              name="chevronRight"
              className="h-3.5 w-3.5 shrink-0 text-outline transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary"
            />
          </Link>
          <LogoutButton compact variant="ghost" size="sm" />
        </div>
      </div>
    </aside>
  );
}
