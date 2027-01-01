"use client";

import Link from "@/components/ui/AppLink";
import { findAdminNavItem } from "@/config/admin";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { AdminBrand } from "./AdminBrand";
import { AdminIcon } from "./AdminIcon";
import { AdminNotifications } from "./AdminNotifications";
import { AdminQuickSearch } from "./AdminQuickSearch";

type AdminTopbarProps = {
  pathname: string;
  roles: readonly string[];
  permissions?: readonly string[];
  pendingBookings?: number;
  pendingEnquiries?: number;
  onOpenMenu: () => void;
};

export function AdminTopbar({
  pathname,
  roles,
  permissions = [],
  pendingBookings = 0,
  pendingEnquiries = 0,
  onOpenMenu,
}: AdminTopbarProps) {
  const website = useWebsiteConfig();
  const current = findAdminNavItem(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant/50 bg-background/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation"
            className="rounded-xs p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface lg:hidden"
          >
            <AdminIcon name="menu" className="h-5 w-5" />
          </button>
          <Link
            href="/admin"
            aria-label={`${website.shortName} admin dashboard`}
            className="inline-flex lg:hidden"
          >
            <AdminBrand variant="mark" className="h-9 w-auto" />
          </Link>
          <nav
            aria-label="Breadcrumb"
            className="hidden min-w-0 items-center gap-2 sm:flex"
          >
            <Link
              href="/admin"
              className="type-label-sm uppercase text-on-surface-variant transition-colors hover:text-primary"
            >
              Admin
            </Link>
            {current && current.href !== "/admin" ? (
              <>
                <AdminIcon
                  name="chevronRight"
                  className="h-3.5 w-3.5 text-outline"
                />
                <span className="type-label-sm truncate uppercase text-on-surface">
                  {current.label}
                </span>
              </>
            ) : null}
          </nav>
          <span className="type-label-sm truncate uppercase text-on-surface sm:hidden">
            {current?.label ?? "Admin"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <AdminQuickSearch
            roles={roles}
            permissions={permissions}
            className="hidden w-56 md:block"
          />
          <AdminNotifications
            pendingBookings={pendingBookings}
            pendingEnquiries={pendingEnquiries}
          />
          <span
            aria-hidden
            className="mx-1 hidden h-6 w-px bg-outline-variant/60 sm:block"
          />
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            aria-label="View client site"
            className="hidden items-center gap-2 rounded-xs px-2.5 py-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary sm:inline-flex"
          >
            <AdminIcon name="external" className="h-4 w-4" />
            <span className="type-label-sm uppercase">View site</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
