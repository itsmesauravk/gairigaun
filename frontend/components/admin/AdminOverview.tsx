"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/ui/AppLink";
import { toast } from "sonner";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type { Booking } from "@/lib/admin/types";
import { formatIsoDate, formatNpr } from "@/lib/format";
import { AdminAvatar } from "./AdminAvatar";
import { AdminBrand } from "./AdminBrand";
import {
  AdminBookingMixChart,
  AdminBookingTrendChart,
  type BookingMixPoint,
  type BookingTrendPoint,
} from "./AdminDashboardCharts";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminIcon } from "./AdminIcon";
import { AdminPageHeader } from "./AdminPageHeader";
import { AdminSectionCard } from "./AdminSectionCard";
import { AdminStatCard } from "./AdminStatCard";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";

type DashboardResponse = {
  stats: {
    bookingsThisMonth: number;
    pendingEnquiries: number;
    pendingEventEnquiries?: number;
    activePackages: number;
    publishedVillas: number;
  };
  bookingTrend: BookingTrendPoint[];
  bookingMix: BookingMixPoint[];
  recentBookings: Booking[];
};

type ClientProfile = {
  displayName?: string;
  description?: string;
  features?: Record<string, boolean>;
};

const quickActions = [
  {
    href: "/admin/bookings",
    label: "Review bookings",
    description: "Respond to pending enquiries",
    icon: "calendar" as const,
  },
  {
    href: "/admin/packages",
    label: "Edit packages",
    description: "Update pricing and inclusions",
    icon: "package" as const,
  },
  {
    href: "/admin/content",
    label: "Update content",
    description: "Sections, gallery and journal",
    icon: "content" as const,
  },
  {
    href: "/admin/team",
    label: "Invite an admin",
    description: "Manage team access and roles",
    icon: "team" as const,
  },
];

const bookingColumns: AdminColumn<Booking>[] = [
  {
    key: "guest",
    header: "Guest",
    render: (booking) => (
      <div className="flex items-center gap-3">
        <AdminAvatar name={booking.guestName} size="sm" />
        <div className="min-w-0">
          <p className="type-label-md truncate text-on-surface">
            {booking.guestName}
          </p>
          <p className="type-body-sm truncate text-on-surface-variant">
            {booking.reference}
          </p>
        </div>
      </div>
    ),
  },
  {
    key: "item",
    header: "Booking",
    render: (booking) => (
      <div>
        <p className="type-body-sm text-on-surface">{booking.item}</p>
        <p className="type-label-sm mt-0.5 uppercase text-outline">
          {booking.type}
        </p>
      </div>
    ),
  },
  {
    key: "dates",
    header: "Dates",
    render: (booking) => (
      <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
        {formatIsoDate(booking.checkIn, "d MMM")} –{" "}
        {formatIsoDate(booking.checkOut, "d MMM yyyy")}
      </span>
    ),
  },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    render: (booking) => (
      <span className="type-body-sm whitespace-nowrap text-on-surface">
        {booking.amount > 0 ? formatNpr(booking.amount) : "To quote"}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (booking) => <AdminStatusBadge status={booking.status} />,
  },
];

const emptyDashboard: DashboardResponse = {
  stats: {
    bookingsThisMonth: 0,
    pendingEnquiries: 0,
    pendingEventEnquiries: 0,
    activePackages: 0,
    publishedVillas: 0,
  },
  bookingTrend: [],
  bookingMix: [],
  recentBookings: [],
};

function hasAnyContentPermission(user: AuthUser): boolean {
  return [
    "content.view",
    "content.publish",
    "content.events.view",
    "content.events.create",
    "content.gallery.view",
    "content.gallery.create",
    "content.journal.view",
    "content.journal.create",
    "content.reviews.view",
    "content.reviews.create",
    "content.newsletter.view",
    "settings.view",
  ].some((permission) => hasPermission(user, permission));
}

export function AdminOverview({ user }: { user: AuthUser }) {
  const website = useWebsiteConfig();
  const [data, setData] = useState<DashboardResponse>(emptyDashboard);
  const [profile, setProfile] = useState<ClientProfile>({
    displayName: website.name,
    description: website.description,
    features: website.features,
  });
  const [loading, setLoading] = useState(true);
  const canViewBookings = hasPermission(user, "bookings.view");
  const canManagePackages = hasPermission(user, "packages.manage");
  const canManageContent = hasAnyContentPermission(user);
  const canManageTeam = hasPermission(user, "team.manage");
  const visibleQuickActions = quickActions.filter((action) => {
    if (action.href === "/admin/bookings") return canViewBookings;
    if (action.href === "/admin/packages") return canManagePackages;
    if (action.href === "/admin/content") return canManageContent;
    if (action.href === "/admin/team") return canManageTeam;
    return true;
  });

  useEffect(() => {
    let active = true;

    async function load() {
      const [dashboardResult, settingsResult] = await Promise.allSettled([
        adminFetch<DashboardResponse>("dashboard"),
        adminFetch<{ clientProfile?: ClientProfile }>("settings"),
      ]);

      if (!active) return;

      if (dashboardResult.status === "fulfilled") {
        setData(dashboardResult.value);
      } else {
        toast.error(
          getAdminErrorMessage(
            dashboardResult.reason,
            "Could not load dashboard data.",
          ),
        );
      }

      if (
        settingsResult.status === "fulfilled" &&
        settingsResult.value.clientProfile
      ) {
        setProfile(settingsResult.value.clientProfile);
      }

      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const firstName = user.displayName.trim().split(/\s+/)[0] || user.displayName;
  const sections = useMemo(() => {
    const features = profile.features ?? website.features;
    return Object.entries(features);
  }, [profile.features, website.features]);
  const enabledSections = sections.filter(([, enabled]) => enabled).length;

  const activity = useMemo(
    () =>
      data.recentBookings.slice(0, 4).map((booking) => ({
        id: booking.id,
        title:
          booking.status === "pending"
            ? "New booking enquiry"
            : `Booking ${booking.status}`,
        description: `${booking.guestName} · ${booking.item}`,
        time: formatIsoDate(booking.createdAt, "d MMM yyyy"),
        actor: booking.guestEmail,
        icon: "calendar" as const,
      })),
    [data.recentBookings],
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}.`}
        description={`Here's what's happening across ${profile.displayName ?? website.name} today.`}
        actions={
          <>
            {canViewBookings ? (
              <Link
                href="/admin/bookings"
                className={buttonStyles({ variant: "outline", size: "sm" })}
              >
                View bookings
              </Link>
            ) : null}
            {canManagePackages ? (
              <Link
                href="/admin/packages"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                Manage packages
              </Link>
            ) : null}
          </>
        }
      />

      <section
        aria-label="Workspace summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="Bookings this month"
          value={loading ? "—" : String(data.stats.bookingsThisMonth)}
          icon="calendar"
          detail="Created this month"
        />
        <AdminStatCard
          label="Pending enquiries"
          value={loading ? "—" : String(data.stats.pendingEnquiries)}
          icon="inbox"
          detail="Need a response"
        />
        <AdminStatCard
          label="Active packages"
          value={loading ? "—" : String(data.stats.activePackages)}
          icon="package"
          detail="Live on the client site"
        />
        <AdminStatCard
          label="Published villas"
          value={loading ? "—" : String(data.stats.publishedVillas)}
          icon="villa"
          detail="Visible to guests"
        />
      </section>

      <section
        aria-label="Booking analytics"
        className="grid gap-6 xl:grid-cols-[1.45fr_1fr]"
      >
        <AdminSectionCard
          title="Bookings & enquiries"
          description="Monthly volume over the last six months."
          action={<Badge tone="secondary">Live data</Badge>}
          bodyClassName="p-4 md:p-5"
        >
          <AdminBookingTrendChart data={data.bookingTrend} />
        </AdminSectionCard>
        <AdminSectionCard
          title="Booking mix"
          description="Share of bookings by type."
          action={<Badge tone="secondary">Live data</Badge>}
          bodyClassName="p-4 md:p-5"
        >
          <AdminBookingMixChart data={data.bookingMix} />
        </AdminSectionCard>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <AdminSectionCard
          title="Recent bookings"
          description="Latest stay, package and event enquiries."
          action={
            <Link
              href="/admin/bookings"
              className="type-label-sm uppercase text-primary hover:underline"
            >
              View all →
            </Link>
          }
          bodyClassName="p-0"
        >
          <AdminDataTable
            columns={bookingColumns}
            rows={data.recentBookings.slice(0, 5)}
            getRowKey={(booking) => booking.id}
            emptyTitle="No bookings yet"
            emptyDescription="New reservations and enquiries will appear here."
            emptyIcon="calendar"
            className="rounded-none border-0"
          />
        </AdminSectionCard>

        <div className="space-y-6">
          <AdminSectionCard
            title="Quick actions"
            description="Jump straight to common tasks."
            bodyClassName="p-2"
          >
            <ul className="space-y-0.5">
              {visibleQuickActions.map((action) => (
                <li key={action.href}>
                  <Link
                    href={action.href}
                    className="flex items-center gap-3 rounded-xs px-3 py-2.5 transition-colors hover:bg-surface-low"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xs bg-primary/10 text-primary">
                      <AdminIcon name={action.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="type-label-md block text-on-surface">
                        {action.label}
                      </span>
                      <span className="type-body-sm block truncate text-on-surface-variant">
                        {action.description}
                      </span>
                    </span>
                    <AdminIcon
                      name="chevronRight"
                      className="h-4 w-4 shrink-0 text-outline"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </AdminSectionCard>

          <AdminSectionCard
            title="Recent activity"
            description="Latest bookings across the workspace."
            bodyClassName="p-0"
          >
            {activity.length === 0 ? (
              <p className="type-body-sm px-5 py-4 text-on-surface-variant">
                No recent activity yet.
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant/40">
                {activity.map((item) => (
                  <li key={item.id} className="flex gap-3 px-5 py-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
                      <AdminIcon name={item.icon} className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="type-label-md text-on-surface">
                        {item.title}
                      </p>
                      <p className="type-body-sm mt-0.5 text-on-surface-variant">
                        {item.description}
                      </p>
                      <p className="type-label-sm mt-1.5 truncate uppercase text-outline">
                        {item.actor} · {item.time}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </AdminSectionCard>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSectionCard
          title="Client site"
          description="Active client configuration."
        >
          <div className="flex flex-wrap items-start gap-5">
            <div className="flex h-24 w-28 shrink-0 items-center justify-center rounded-xs border border-outline-variant/60 bg-surface-low p-3">
              <AdminBrand className="h-16 w-auto" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="type-title-md text-on-surface">
                {profile.displayName ?? website.name}
              </h3>
              <p className="type-body-sm mt-1 text-on-surface-variant">
                {profile.description ?? website.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="primary">{website.id}</Badge>
                <Badge tone="neutral">
                  {enabledSections}/{sections.length} sections on
                </Badge>
                <Badge tone="neutral">
                  {data.stats.activePackages} packages
                </Badge>
              </div>
            </div>
          </div>
          <div className="mt-5 border-t border-outline-variant/50 pt-4">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="type-label-sm inline-flex items-center gap-2 uppercase text-primary hover:underline"
            >
              Open client site
              <AdminIcon name="arrowUpRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </AdminSectionCard>

        <AdminSectionCard
          title="Site sections"
          description="Enabled in the client profile settings."
        >
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {sections.map(([name, enabled]) => (
              <li
                key={name}
                className="flex items-center justify-between gap-2 rounded-xs bg-surface-low px-3 py-2"
              >
                <span className="type-body-sm capitalize">{name}</span>
                <span
                  className={`type-label-sm uppercase ${
                    enabled ? "text-primary" : "text-outline"
                  }`}
                >
                  {enabled ? "On" : "Off"}
                </span>
              </li>
            ))}
          </ul>
        </AdminSectionCard>
      </div>
    </div>
  );
}
