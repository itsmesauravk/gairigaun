"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "@/components/ui/AppLink";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameMonth,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  getBookingPublicLink,
  getEnquiryPublicLink,
} from "@/lib/admin/booking-links";
import type { Booking, EventEnquiryRecord } from "@/lib/admin/types";
import { formatIsoDate, formatNpr } from "@/lib/format";
import { AdminIcon } from "./AdminIcon";
import { AdminStatusBadge } from "./AdminStatusBadge";

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS_PER_DAY = 3;

type BookingStyle = {
  chip: string;
  dot: string;
  accent: string;
  label: string;
};

const bookingStatusStyles: Record<Booking["status"], BookingStyle> = {
  pending: {
    chip: "border-l-secondary bg-secondary/10 text-secondary",
    dot: "bg-secondary",
    accent: "border-l-secondary",
    label: "Pending",
  },
  confirmed: {
    chip: "border-l-primary bg-primary/10 text-primary",
    dot: "bg-primary",
    accent: "border-l-primary",
    label: "Confirmed",
  },
  completed: {
    chip: "border-l-outline bg-surface-container text-on-surface-variant",
    dot: "bg-outline",
    accent: "border-l-outline",
    label: "Completed",
  },
  cancelled: {
    chip: "border-l-error bg-error/10 text-error line-through",
    dot: "bg-error",
    accent: "border-l-error",
    label: "Cancelled",
  },
  rejected: {
    chip: "border-l-error bg-error/10 text-error line-through",
    dot: "bg-error",
    accent: "border-l-error",
    label: "Rejected",
  },
};

type EnquiryStyle = {
  chip: string;
  dot: string;
  accent: string;
  tone: "secondary" | "primary" | "neutral";
  label: string;
};

const enquiryStatusStyles: Record<
  EventEnquiryRecord["status"],
  EnquiryStyle
> = {
  pending: {
    chip: "border-l-secondary bg-secondary/10 text-secondary",
    dot: "bg-secondary",
    accent: "border-l-secondary",
    tone: "secondary",
    label: "Pending",
  },
  contacted: {
    chip: "border-l-primary bg-primary/10 text-primary",
    dot: "bg-primary",
    accent: "border-l-primary",
    tone: "primary",
    label: "Contacted",
  },
  closed: {
    chip: "border-l-outline bg-surface-container text-on-surface-variant",
    dot: "bg-outline",
    accent: "border-l-outline",
    tone: "neutral",
    label: "Closed",
  },
};

type CalendarEntry =
  | { kind: "booking"; key: string; booking: Booking }
  | { kind: "enquiry"; key: string; enquiry: EventEnquiryRecord };

function addEntry(
  map: Map<string, CalendarEntry[]>,
  date: string,
  entry: CalendarEntry,
) {
  const list = map.get(date);
  if (list) list.push(entry);
  else map.set(date, [entry]);
}

function addBookingDates(
  map: Map<string, CalendarEntry[]>,
  booking: Booking,
) {
  const start = parseISO(booking.checkIn);
  const end = parseISO(booking.checkOut);
  if (!isValid(start)) return;
  if (!isValid(end) || !isBefore(start, end)) {
    addEntry(map, format(start, "yyyy-MM-dd"), {
      kind: "booking",
      key: `booking-${booking.id}`,
      booking,
    });
    return;
  }

  // A stay occupies each night from check-in up to (but not including)
  // check-out. Cap very long ranges defensively so a bad record cannot lock
  // up the calendar renderer.
  let cursor = start;
  let guard = 0;
  while (isBefore(cursor, end) && guard < 370) {
    addEntry(map, format(cursor, "yyyy-MM-dd"), {
      kind: "booking",
      key: `booking-${booking.id}`,
      booking,
    });
    cursor = addDays(cursor, 1);
    guard += 1;
  }
}

function Detail({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="type-label-sm uppercase text-on-surface-variant">
        {label}
      </dt>
      <dd className="type-body-sm mt-1 text-on-surface">{children}</dd>
    </div>
  );
}

export function AdminBookingsCalendar({
  bookings,
  enquiries,
  loading = false,
  onOpenBooking,
  onOpenEnquiry,
}: {
  bookings: Booking[];
  enquiries: EventEnquiryRecord[];
  loading?: boolean;
  onOpenBooking?: (booking: Booking) => void;
  onOpenEnquiry?: (enquiry: EventEnquiryRecord) => void;
}) {
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const defaultSelection = useMemo(() => {
    const dates = [
      ...bookings.map((booking) => booking.checkIn),
      ...enquiries.map((enquiry) => enquiry.date),
    ]
      .filter(Boolean)
      .sort();
    if (!dates.length) return todayIso;
    return dates.find((date) => date >= todayIso) ?? dates[dates.length - 1];
  }, [bookings, enquiries, todayIso]);

  // Null overrides mean "follow the data" — when bookings finish loading the
  // view automatically lands on the next active date without an effect.
  const [monthOverride, setMonthOverride] = useState<Date | null>(null);
  const [selectedDateOverride, setSelectedDateOverride] = useState<
    string | null
  >(null);
  // Status chips in the legend can hide or show rows, e.g. hide cancelled.
  const [hiddenStatuses, setHiddenStatuses] = useState<Set<string>>(
    () => new Set(),
  );
  const selectedDate = selectedDateOverride ?? defaultSelection;
  const fallbackDate = parseISO(defaultSelection);
  const month =
    monthOverride ??
    startOfMonth(isValid(fallbackDate) ? fallbackDate : new Date());

  function toggleStatus(key: string) {
    setHiddenStatuses((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const booking of bookings) {
      if (hiddenStatuses.has(`booking:${booking.status}`)) continue;
      addBookingDates(map, booking);
    }
    for (const enquiry of enquiries) {
      if (!enquiry.date) continue;
      if (hiddenStatuses.has(`enquiry:${enquiry.status}`)) continue;
      addEntry(map, enquiry.date, {
        kind: "enquiry",
        key: `enquiry-${enquiry.id}`,
        enquiry,
      });
    }
    return map;
  }, [bookings, enquiries, hiddenStatuses]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 0 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 0 }),
      }),
    [month],
  );

  const selectedEntries = entriesByDate.get(selectedDate) ?? [];
  const selectedLabel = isValid(parseISO(selectedDate))
    ? format(parseISO(selectedDate), "EEEE, d MMMM yyyy")
    : selectedDate;

  const monthEntryCount = useMemo(() => {
    let count = 0;
    for (const day of days) {
      if (!isSameMonth(day, month)) continue;
      count += entriesByDate.get(format(day, "yyyy-MM-dd"))?.length ?? 0;
    }
    return count;
  }, [days, month, entriesByDate]);

  const bookingCounts = useMemo<Record<Booking["status"], number>>(() => {
    const counts = {
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      rejected: 0,
    };
    for (const booking of bookings) counts[booking.status] += 1;
    return counts;
  }, [bookings]);

  const enquiryCounts = useMemo<
    Record<EventEnquiryRecord["status"], number>
  >(() => {
    const counts = { pending: 0, contacted: 0, closed: 0 };
    for (const enquiry of enquiries) counts[enquiry.status] += 1;
    return counts;
  }, [enquiries]);

  function changeMonth(nextMonth: Date) {
    setMonthOverride(startOfMonth(nextMonth));
  }

  function goToToday() {
    const today = new Date();
    const iso = format(today, "yyyy-MM-dd");
    setMonthOverride(startOfMonth(today));
    setSelectedDateOverride(iso);
  }

  function moveSelectedDay(offset: number) {
    const parsed = parseISO(selectedDate);
    const base = isValid(parsed) ? parsed : new Date();
    const next = addDays(base, offset);
    setMonthOverride(startOfMonth(next));
    setSelectedDateOverride(format(next, "yyyy-MM-dd"));
  }

  if (loading && bookings.length === 0 && enquiries.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
        <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
        <span className="type-body-sm">Loading calendar…</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="type-label-sm uppercase text-secondary">Bookings calendar</p>
            <h2 className="type-headline-sm mt-1 text-on-surface tabular-nums">
              {format(month, "MMMM yyyy")}
            </h2>
            <p className="type-body-sm mt-1 text-on-surface-variant">
              Every requested stay, package and event — color-coded by status.{" "}
              {monthEntryCount > 0
                ? `${monthEntryCount} day ${monthEntryCount === 1 ? "entry" : "entries"} in view.`
                : "No requests in this month."}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => changeMonth(subMonths(month, 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xs border border-outline-variant text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            >
              <AdminIcon
                name="chevronRight"
                className="h-4 w-4 rotate-180"
              />
            </button>
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => changeMonth(addMonths(month, 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xs border border-outline-variant text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            >
              <AdminIcon name="chevronRight" className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-outline-variant/50 pt-4 lg:grid-cols-2">
          <div className="rounded-xs border border-outline-variant/50 bg-surface-low p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="type-label-sm uppercase tracking-[0.12em] text-outline">
                Bookings
              </p>
              <span className="type-label-sm tabular-nums text-on-surface-variant">
                {bookings.length} total
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                Object.entries(bookingStatusStyles) as [
                  Booking["status"],
                  BookingStyle,
                ][]
              ).map(([status, style]) => {
                const hidden = hiddenStatuses.has(`booking:${status}`);
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => toggleStatus(`booking:${status}`)}
                    aria-pressed={!hidden}
                    title={hidden ? `Show ${style.label} bookings` : `Hide ${style.label} bookings`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-outline-variant/50 bg-surface-lowest px-2.5 py-1 text-on-surface-variant transition-colors hover:border-primary/50",
                      hidden && "opacity-40 line-through",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn("h-2 w-2 rounded-full", style.dot)}
                    />
                    <span className="type-label-sm">{style.label}</span>
                    <span className="type-label-sm tabular-nums text-outline">
                      {bookingCounts[status]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="rounded-xs border border-outline-variant/50 bg-surface-low p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="type-label-sm uppercase tracking-[0.12em] text-outline">
                Enquiries
              </p>
              <span className="type-label-sm tabular-nums text-on-surface-variant">
                {enquiries.length} total
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                Object.entries(enquiryStatusStyles) as [
                  EventEnquiryRecord["status"],
                  EnquiryStyle,
                ][]
              ).map(([status, style]) => {
                const hidden = hiddenStatuses.has(`enquiry:${status}`);
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => toggleStatus(`enquiry:${status}`)}
                    aria-pressed={!hidden}
                    title={hidden ? `Show ${style.label} enquiries` : `Hide ${style.label} enquiries`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-outline-variant/50 bg-surface-lowest px-2.5 py-1 text-on-surface-variant transition-colors hover:border-primary/50",
                      hidden && "opacity-40 line-through",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn("h-2 w-2 rounded-full", style.dot)}
                    />
                    <span className="type-label-sm">{style.label}</span>
                    <span className="type-label-sm tabular-nums text-outline">
                      {enquiryCounts[status]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {hiddenStatuses.size > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xs border border-outline-variant/50 bg-surface-low px-3 py-2">
            <p className="type-body-sm text-on-surface-variant">
              {hiddenStatuses.size} status filter
              {hiddenStatuses.size === 1 ? "" : "s"} hidden.
            </p>
            <button
              type="button"
              onClick={() => setHiddenStatuses(new Set())}
              className="type-label-sm uppercase text-primary transition-colors hover:text-primary-container"
            >
              Show all
            </button>
          </div>
        ) : null}

        <div className="mt-4 pb-1">
          <div>
            <div className="grid grid-cols-7 gap-1">
              {weekDays.map((day) => (
                <span
                  key={day}
                  className="type-label-sm py-2 text-center uppercase text-outline"
                >
                  {day}
                </span>
              ))}
            </div>
            <div
              className="grid grid-cols-7 gap-1"
              role="group"
              aria-label={`Bookings calendar for ${format(month, "MMMM yyyy")}`}
            >
              {days.map((day) => {
                const iso = format(day, "yyyy-MM-dd");
                const inMonth = isSameMonth(day, month);
                if (!inMonth) {
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => {
                        setMonthOverride(startOfMonth(day));
                        setSelectedDateOverride(iso);
                      }}
                      aria-label={`Go to ${format(day, "d MMMM yyyy")}`}
                      title={`Go to ${format(day, "d MMM yyyy")}`}
                      className="min-h-16 rounded-xs border border-dashed border-outline-variant/30 bg-surface-low/40 p-1.5 text-left align-top transition-colors hover:border-primary/40 hover:bg-surface-low sm:min-h-24"
                    >
                      <span className="type-label-sm tabular-nums text-outline/50">
                        {format(day, "d")}
                      </span>
                    </button>
                  );
                }

                const dayEntries = entriesByDate.get(iso) ?? [];
                const selected = selectedDate === iso;
                const today = todayIso === iso;
                const isWeekend = day.getDay() === 0 || day.getDay() === 6;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDateOverride(iso)}
                    aria-pressed={selected}
                    aria-label={`${format(day, "d MMMM yyyy")}, ${dayEntries.length} ${
                      dayEntries.length === 1 ? "entry" : "entries"
                    }`}
                    className={cn(
                      "flex min-h-16 flex-col gap-1 rounded-xs border p-1.5 text-left align-top transition-colors sm:min-h-24",
                      selected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : today
                          ? "border-secondary/60 bg-surface-lowest hover:border-primary/40"
                          : "border-outline-variant/50 bg-surface-lowest hover:border-primary/40",
                      isWeekend && !selected ? "bg-surface-low" : undefined,
                    )}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "type-label-sm tabular-nums",
                          selected
                            ? "text-primary"
                            : today
                              ? "font-bold text-secondary"
                              : "text-on-surface-variant",
                        )}
                      >
                        {format(day, "d")}
                      </span>
                      {today ? (
                        <span className="type-label-sm uppercase text-secondary">
                          Today
                        </span>
                      ) : null}
                    </span>
                    {dayEntries.length > 0 ? (
                      <span
                        aria-hidden
                        className="flex flex-wrap gap-0.5 sm:hidden"
                      >
                        {dayEntries.slice(0, 8).map((entry) => (
                          <span
                            key={entry.key}
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              entry.kind === "booking"
                                ? bookingStatusStyles[entry.booking.status].dot
                                : enquiryStatusStyles[entry.enquiry.status].dot,
                            )}
                          />
                        ))}
                      </span>
                    ) : null}
                    <span className="hidden flex-col gap-1 sm:flex">
                      {dayEntries
                        .slice(0, MAX_CHIPS_PER_DAY)
                        .map((entry) => {
                          if (entry.kind === "booking") {
                            const style =
                              bookingStatusStyles[entry.booking.status];
                            return (
                              <span
                                key={entry.key}
                                title={`${entry.booking.reference} · ${entry.booking.item} · ${entry.booking.guestName} (${style.label})`}
                                className={cn(
                                  "block truncate rounded-xs border-l-2 px-1.5 py-0.5 text-[11px] leading-tight",
                                  style.chip,
                                )}
                              >
                                {entry.booking.item} · {entry.booking.guestName}
                              </span>
                            );
                          }
                          const style =
                            enquiryStatusStyles[entry.enquiry.status];
                          return (
                            <span
                              key={entry.key}
                              title={`${entry.enquiry.reference} · ${entry.enquiry.eventType} · ${entry.enquiry.name} (${style.label})`}
                              className={cn(
                                "block truncate rounded-xs border-l-2 px-1.5 py-1 text-[11px] leading-tight",
                                style.chip,
                              )}
                            >
                              {entry.enquiry.eventType} · {entry.enquiry.name}
                            </span>
                          );
                        })}
                      {dayEntries.length > MAX_CHIPS_PER_DAY ? (
                        <span className="type-label-sm px-1 text-outline">
                          +{dayEntries.length - MAX_CHIPS_PER_DAY} more
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="type-title-lg text-on-surface">
              Details for {selectedLabel}
            </h3>
            <p className="type-body-sm text-on-surface-variant">
              {selectedEntries.length}{" "}
              {selectedEntries.length === 1 ? "request" : "requests"} on this
              day.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous day"
              onClick={() => moveSelectedDay(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-xs border border-outline-variant text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            >
              <AdminIcon
                name="chevronRight"
                className="h-4 w-4 rotate-180"
              />
            </button>
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <button
              type="button"
              aria-label="Next day"
              onClick={() => moveSelectedDay(1)}
              className="flex h-9 w-9 items-center justify-center rounded-xs border border-outline-variant text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            >
              <AdminIcon name="chevronRight" className="h-4 w-4" />
            </button>
          </div>
        </div>

        {selectedEntries.length === 0 ? (
          <div className="rounded-xs border border-dashed border-outline-variant bg-surface-low p-8 text-center">
            <p className="type-title-md text-on-surface">
              No bookings or enquiries on this day
            </p>
            <p className="type-body-sm mt-1 text-on-surface-variant">
              Pick a date with a colored entry in the calendar above to see the
              full request details.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {selectedEntries.map((entry) => {
              if (entry.kind === "booking") {
                const booking = entry.booking;
                const style = bookingStatusStyles[booking.status];
                const publicLink = getBookingPublicLink(booking);
                return (
                  <article
                    key={entry.key}
                    className={cn(
                      "rounded-xs border border-outline-variant/60 border-l-4 bg-surface-lowest p-5",
                      style.accent,
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <AdminStatusBadge status={booking.status} />
                          <span className="type-label-sm uppercase text-outline">
                            {booking.reference}
                          </span>
                          <Badge tone="neutral" className="capitalize">
                            {booking.type}
                          </Badge>
                        </div>
                        <h4 className="type-title-lg mt-2 text-on-surface">
                          {booking.item}
                        </h4>
                        <p className="type-body-sm text-on-surface-variant">
                          {booking.guestName} · {booking.guestEmail}
                          {booking.guestPhone ? ` · ${booking.guestPhone}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {publicLink ? (
                          <Link
                            href={publicLink.href}
                            target="_blank"
                            rel="noreferrer"
                            className="type-label-sm inline-flex items-center gap-1.5 uppercase text-primary underline-offset-4 hover:underline"
                          >
                            {publicLink.label}
                            <AdminIcon name="external" className="h-3.5 w-3.5" />
                          </Link>
                        ) : null}
                        {onOpenBooking ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenBooking(booking)}
                            iconLeft={
                              <AdminIcon name="eye" className="h-3.5 w-3.5" />
                            }
                          >
                            Open booking
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-3 border-t border-outline-variant/50 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                      <Detail label="Requested dates">
                        {formatIsoDate(booking.checkIn, "d MMM yyyy")} –{" "}
                        {formatIsoDate(booking.checkOut, "d MMM yyyy")}
                      </Detail>
                      <Detail label="Guests">{booking.guests}</Detail>
                      <Detail label="Amount">
                        {booking.amount > 0
                          ? formatNpr(booking.amount)
                          : "To quote"}
                      </Detail>
                      <Detail label="Deposit / Paid">
                        {booking.deposit ? formatNpr(booking.deposit) : "—"} /{" "}
                        {booking.amountPaid
                          ? formatNpr(booking.amountPaid)
                          : "—"}
                      </Detail>
                      <Detail label="Source">
                        {booking.source || "website"}
                      </Detail>
                      <Detail label="Created">
                        {formatIsoDate(booking.createdAt, "d MMM yyyy, HH:mm")}
                      </Detail>
                    </dl>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xs border border-outline-variant/50 bg-surface-low p-3">
                        <p className="type-label-sm uppercase text-on-surface-variant">
                          Guest notes
                        </p>
                        <p className="type-body-sm mt-1.5 whitespace-pre-wrap text-on-surface">
                          {booking.notes || "No guest notes."}
                        </p>
                      </div>
                      <div className="rounded-xs border border-secondary/25 bg-secondary/5 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="type-label-sm uppercase text-secondary">
                            Admin notes
                          </p>
                          <Badge tone="secondary">Admin only</Badge>
                        </div>
                        <p className="type-body-sm mt-1.5 whitespace-pre-wrap text-on-surface">
                          {booking.adminNotes || "No admin notes yet."}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              }

              const enquiry = entry.enquiry;
              const style = enquiryStatusStyles[enquiry.status];
              const publicLink = getEnquiryPublicLink();
              return (
                <article
                  key={entry.key}
                  className={cn(
                    "rounded-xs border border-outline-variant/60 border-l-4 bg-surface-lowest p-5",
                    style.accent,
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={style.tone}>{style.label}</Badge>
                        <span className="type-label-sm uppercase text-outline">
                          {enquiry.reference}
                        </span>
                        <Badge tone="neutral">Event enquiry</Badge>
                      </div>
                      <h4 className="type-title-lg mt-2 text-on-surface">
                        {enquiry.eventType}
                      </h4>
                      <p className="type-body-sm text-on-surface-variant">
                        {enquiry.name} · {enquiry.email} · {enquiry.phone}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={publicLink.href}
                        target="_blank"
                        rel="noreferrer"
                        className="type-label-sm inline-flex items-center gap-1.5 uppercase text-primary underline-offset-4 hover:underline"
                      >
                        {publicLink.label}
                        <AdminIcon name="external" className="h-3.5 w-3.5" />
                      </Link>
                      {onOpenEnquiry ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenEnquiry(enquiry)}
                          iconLeft={
                            <AdminIcon name="eye" className="h-3.5 w-3.5" />
                          }
                        >
                          Open enquiry
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <dl className="mt-4 grid gap-3 border-t border-outline-variant/50 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Detail label="Requested date">
                      {formatIsoDate(enquiry.date, "EEEE, d MMM yyyy")}
                    </Detail>
                    <Detail label="Guests">{enquiry.guests}</Detail>
                    <Detail label="Organisation">
                      {enquiry.organisation || "—"}
                    </Detail>
                    <Detail label="Created">
                      {formatIsoDate(enquiry.createdAt, "d MMM yyyy, HH:mm")}
                    </Detail>
                  </dl>

                  <div className="mt-4 rounded-xs border border-outline-variant/50 bg-surface-low p-3">
                    <p className="type-label-sm uppercase text-on-surface-variant">
                      Enquiry notes
                    </p>
                    <p className="type-body-sm mt-1.5 whitespace-pre-wrap text-on-surface">
                      {enquiry.notes || "No notes provided."}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
