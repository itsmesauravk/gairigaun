"use client";

import { useState } from "react";
import Link from "@/components/ui/AppLink";
import * as Popover from "@radix-ui/react-popover";
import { cn } from "@/lib/cn";
import { AdminIcon } from "./AdminIcon";

type AdminNotificationsProps = {
  pendingBookings?: number;
  pendingEnquiries?: number;
};

type NotificationItem = {
  id: string;
  title: string;
  description: string;
  time: string;
  href: string;
  unread: boolean;
};

export function AdminNotifications({
  pendingBookings = 0,
  pendingEnquiries = 0,
}: AdminNotificationsProps) {
  const [readIds, setReadIds] = useState<string[]>([]);

  const notifications: NotificationItem[] = [
    ...(pendingBookings > 0
      ? [
          {
            id: "pending-bookings",
            title: `${pendingBookings} pending booking${pendingBookings === 1 ? "" : "s"}`,
            description:
              "New stay, package or event booking requests are waiting for confirmation.",
            time: "Needs review",
            href: "/admin/bookings",
            unread: !readIds.includes("pending-bookings"),
          },
        ]
      : []),
    ...(pendingEnquiries > 0
      ? [
          {
            id: "pending-enquiries",
            title: `${pendingEnquiries} pending event enquir${pendingEnquiries === 1 ? "y" : "ies"}`,
            description: "Event enquiries submitted from the client site need a response.",
            time: "Needs response",
            href: "/admin/enquiries",
            unread: !readIds.includes("pending-enquiries"),
          },
        ]
      : []),
  ];

  const unreadCount = notifications.filter((item) => item.unread).length;

  function markAllRead() {
    setReadIds(notifications.map((item) => item.id));
  }

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
          className="relative rounded-xs p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
        >
          <AdminIcon name="bell" className="h-5 w-5" />
          {unreadCount > 0 ? (
            <span
              aria-hidden
              className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full border-2 border-background bg-secondary"
            />
          ) : null}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-50 w-80 overflow-hidden rounded-xs border border-outline-variant/60 bg-surface-lowest shadow-warm focus:outline-none"
        >
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant/50 px-4 py-3">
            <div>
              <p className="type-title-md text-on-surface">Notifications</p>
              <p className="type-body-sm text-on-surface-variant">
                {unreadCount > 0
                  ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                  : "You're all caught up"}
              </p>
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="type-label-sm uppercase text-primary hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>
          {notifications.length > 0 ? (
            <ul className="max-h-80 divide-y divide-outline-variant/40 overflow-y-auto">
              {notifications.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() =>
                      setReadIds((current) =>
                        current.includes(item.id)
                          ? current
                          : [...current, item.id],
                      )
                    }
                    className={cn(
                      "flex gap-3 px-4 py-3 transition-colors hover:bg-surface-low",
                      item.unread ? "bg-primary/[0.035]" : "bg-transparent",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                        item.unread ? "bg-primary" : "bg-outline-variant",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="type-label-md text-on-surface">
                        {item.title}
                      </p>
                      <p className="type-body-sm mt-0.5 text-on-surface-variant">
                        {item.description}
                      </p>
                      <p className="type-label-sm mt-1.5 uppercase text-outline">
                        {item.time}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="type-body-sm px-4 py-8 text-center text-on-surface-variant">
              No pending bookings or enquiries right now.
            </p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
