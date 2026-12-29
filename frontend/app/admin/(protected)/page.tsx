import Link from "next/link";
import { activeClient } from "@/config/client";
import { AdminAvatar } from "@/components/admin/AdminAvatar";
import { AdminBrand } from "@/components/admin/AdminBrand";
import { AdminBookingMixChart, AdminBookingTrendChart } from "@/components/admin/AdminDashboardCharts";
import { AdminDataTable, type AdminColumn } from "@/components/admin/AdminDataTable";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminSectionCard } from "@/components/admin/AdminSectionCard";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { requireAdminUser } from "@/lib/auth/session";
import { defaultPackages, villas } from "@/lib/content";
import { formatIsoDate, formatNpr } from "@/lib/format";
import { sampleActivity, sampleBookings } from "@/lib/admin/sample-data";
import type { Booking } from "@/lib/admin/types";

export const instant = false;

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
        {formatNpr(booking.amount)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (booking) => <AdminStatusBadge status={booking.status} />,
  },
];

export default async function AdminOverviewPage() {
  const user = await requireAdminUser();
  const firstName = user.displayName.trim().split(/\s+/)[0] || user.displayName;
  const pendingCount = sampleBookings.filter(
    (booking) => booking.status === "pending",
  ).length;
  const activePackages = defaultPackages.filter((pkg) => pkg.active).length;
  const sections = Object.entries(activeClient.features);
  const enabledSections = sections.filter(([, enabled]) => enabled).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}.`}
        description={`Here's what's happening across ${activeClient.displayName} today.`}
        actions={
          <>
            <Link
              href="/admin/bookings"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              View bookings
            </Link>
            <Link
              href="/admin/packages"
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              Manage packages
            </Link>
          </>
        }
      />

      <section
        aria-label="Workspace summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="Bookings this month"
          value="24"
          icon="calendar"
          trend={{ value: "+12%" }}
          detail="vs last month"
        />
        <AdminStatCard
          label="Pending enquiries"
          value={String(pendingCount)}
          icon="inbox"
          detail="Need a response"
        />
        <AdminStatCard
          label="Active packages"
          value={String(activePackages)}
          icon="package"
          detail="Live on the client site"
        />
        <AdminStatCard
          label="Published villas"
          value={String(villas.length)}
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
          action={<Badge tone="secondary">Sample data</Badge>}
          bodyClassName="p-4 md:p-5"
        >
          <AdminBookingTrendChart />
        </AdminSectionCard>
        <AdminSectionCard
          title="Booking mix"
          description="Share of bookings by type."
          action={<Badge tone="secondary">Sample data</Badge>}
          bodyClassName="p-4 md:p-5"
        >
          <AdminBookingMixChart />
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
            rows={sampleBookings.slice(0, 5)}
            getRowKey={(booking) => booking.id}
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
              {quickActions.map((action) => (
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
            description="Sample workspace updates."
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-outline-variant/40">
              {sampleActivity.slice(0, 4).map((item) => (
                <li key={item.id} className="flex gap-3 px-5 py-3.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
                    <AdminIcon name={item.icon} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="type-label-md text-on-surface">{item.title}</p>
                    <p className="type-body-sm mt-0.5 text-on-surface-variant">
                      {item.description}
                    </p>
                    <p className="type-label-sm mt-1.5 uppercase text-outline">
                      {item.actor} · {item.time}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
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
                {activeClient.displayName}
              </h3>
              <p className="type-body-sm mt-1 text-on-surface-variant">
                {activeClient.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="primary">{activeClient.id}</Badge>
                <Badge tone="neutral">
                  {enabledSections}/{sections.length} sections on
                </Badge>
                <Badge tone="neutral">{defaultPackages.length} packages</Badge>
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
          description="Enabled in the active client config."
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
