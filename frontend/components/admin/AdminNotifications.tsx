"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { cn } from "@/lib/cn";
import { AdminIcon } from "./AdminIcon";

type Notification = {
  id: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
};

const initialNotifications: Notification[] = [
  {
    id: "note-1",
    title: "New booking enquiry",
    description: "Nisha Basnet requested Valentine's Garden Dinner.",
    time: "12 min ago",
    unread: true,
  },
  {
    id: "note-2",
    title: "Package review due",
    description: "Weekend Unwind was updated by Priya Gurung.",
    time: "1 hour ago",
    unread: true,
  },
  {
    id: "note-3",
    title: "Invitation accepted",
    description: "Maya Rai joined the admin workspace.",
    time: "Yesterday",
    unread: false,
  },
];

export function AdminNotifications() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const unreadCount = notifications.filter((item) => item.unread).length;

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
                onClick={() =>
                  setNotifications((items) =>
                    items.map((item) => ({ ...item, unread: false })),
                  )
                }
                className="type-label-sm uppercase text-primary hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>
          <ul className="max-h-80 divide-y divide-outline-variant/40 overflow-y-auto">
            {notifications.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex gap-3 px-4 py-3",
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
                  <p className="type-label-md text-on-surface">{item.title}</p>
                  <p className="type-body-sm mt-0.5 text-on-surface-variant">
                    {item.description}
                  </p>
                  <p className="type-label-sm mt-1.5 uppercase text-outline">
                    {item.time}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
