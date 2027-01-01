"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { adminFetch } from "@/lib/admin/api";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";

export function AdminShell({
  user,
  children,
}: {
  user: AuthUser;
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingBookings, setPendingBookings] = useState(0);
  const [pendingEnquiries, setPendingEnquiries] = useState(0);

  // Load once when the admin workspace opens; badges are intentionally
  // static until the next dashboard load rather than polling in realtime.
  const canViewBookings = hasPermission(user, "bookings.view");

  useEffect(() => {
    if (!canViewBookings) return;
    let active = true;
    adminFetch<{
      stats?: {
        pendingBookings?: number;
        pendingEventEnquiries?: number;
      };
    }>("dashboard")
      .then((data) => {
        if (active) {
          setPendingBookings(data.stats?.pendingBookings ?? 0);
          setPendingEnquiries(data.stats?.pendingEventEnquiries ?? 0);
        }
      })
      .catch(() => {
        // Keep counts hidden if the dashboard request fails.
      });
    return () => {
      active = false;
    };
  }, [canViewBookings]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <AdminSidebar
        user={user}
        pathname={pathname}
        pendingBookings={pendingBookings}
        pendingEnquiries={pendingEnquiries}
        className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:flex"
      />

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-inverse-surface/45 backdrop-blur-[2px]"
          />
          <div className="animate-drawer-enter relative z-10 h-full w-72 max-w-[86vw]">
            <AdminSidebar
              user={user}
              pathname={pathname}
              pendingBookings={pendingBookings}
              pendingEnquiries={pendingEnquiries}
              onNavigate={() => setMobileOpen(false)}
              onClose={() => setMobileOpen(false)}
              className="h-full w-full shadow-warm"
            />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <AdminTopbar
          pathname={pathname}
          roles={user.roles}
          permissions={user.permissions}
          pendingBookings={pendingBookings}
          pendingEnquiries={pendingEnquiries}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
