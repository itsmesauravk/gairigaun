"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { TextareaField } from "@/components/ui/TextareaField";
import { defaultPackages, events, villas } from "@/lib/content";
import { formatIsoDate, formatNpr } from "@/lib/format";
import { sampleBookings } from "@/lib/admin/sample-data";
import type { Booking, BookingStatus } from "@/lib/admin/types";
import { AdminAvatar } from "./AdminAvatar";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminIcon } from "./AdminIcon";
import { AdminSearchField } from "./AdminSearchField";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";

type TabId = "all" | BookingStatus;
type TypeFilter = "all" | Booking["type"];

const tabs: { id: TabId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

const emptyForm = {
  guestName: "",
  guestEmail: "",
  guestPhone: "",
  type: "stay" as Booking["type"],
  item: villas[0]?.name ?? "",
  checkIn: "",
  checkOut: "",
  guests: 2,
  notes: "",
};

export function AdminBookingsView() {
  const [bookings, setBookings] = useState<Booking[]>(sampleBookings);
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const counts = useMemo(() => {
    const result: Record<TabId, number> = {
      all: bookings.length,
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const booking of bookings) result[booking.status] += 1;
    return result;
  }, [bookings]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (activeTab !== "all" && booking.status !== activeTab) return false;
      if (typeFilter !== "all" && booking.type !== typeFilter) return false;
      if (!normalized) return true;
      return [
        booking.reference,
        booking.guestName,
        booking.guestEmail,
        booking.item,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });
  }, [activeTab, bookings, query, typeFilter]);

  function updateBookingStatus(id: string, status: BookingStatus) {
    setBookings((items) =>
      items.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    setSelected((current) =>
      current && current.id === id ? { ...current, status } : current,
    );
    const labels: Record<BookingStatus, string> = {
      pending: "marked as pending",
      confirmed: "confirmed",
      completed: "marked as completed",
      cancelled: "cancelled",
    };
    toast.success(`Booking ${labels[status]} (UI preview).`);
  }

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !form.guestName.trim() ||
      !form.guestEmail.trim() ||
      !form.checkIn ||
      !form.checkOut
    ) {
      toast.error("Please complete the guest, email and date fields.");
      return;
    }
    if (form.checkOut < form.checkIn) {
      toast.error("Check-out must be on or after check-in.");
      return;
    }
    const booking: Booking = {
      id: `bk-${Date.now()}`,
      reference: `GR-${Math.floor(1000 + Math.random() * 9000)}`,
      guestName: form.guestName.trim(),
      guestEmail: form.guestEmail.trim(),
      guestPhone: form.guestPhone.trim() || "—",
      item: form.item,
      type: form.type,
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      guests: Number(form.guests) || 1,
      amount: 0,
      status: "pending",
      createdAt: new Date().toISOString().slice(0, 10),
      notes: form.notes.trim() || undefined,
    };
    setBookings((items) => [booking, ...items]);
    setActiveTab("all");
    setQuery("");
    setTypeFilter("all");
    setForm(emptyForm);
    setNewOpen(false);
    toast.success("Booking draft created (UI preview).");
  }

  const columns: AdminColumn<Booking>[] = [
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
              {booking.guestEmail}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "reference",
      header: "Reference",
      render: (booking) => (
        <span className="type-label-sm uppercase text-on-surface-variant">
          {booking.reference}
        </span>
      ),
    },
    {
      key: "item",
      header: "Booking",
      render: (booking) => (
        <div>
          <p className="type-body-sm text-on-surface">{booking.item}</p>
          <p className="type-label-sm mt-0.5 uppercase text-outline">
            {booking.type} · {booking.guests} guest
            {booking.guests === 1 ? "" : "s"}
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
    {
      key: "actions",
      header: "",
      align: "right",
      render: (booking) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelected(booking)}
          iconLeft={<AdminIcon name="eye" className="h-3.5 w-3.5" />}
        >
          View
        </Button>
      ),
    },
  ];

  const itemOptions =
    form.type === "stay"
      ? villas.map((villa) => villa.name)
      : form.type === "package"
        ? defaultPackages.map((pkg) => pkg.name)
        : events.map((event) => event.title);

  return (
    <div className="space-y-5">
      <AdminTabs
        tabs={tabs.map((tab) => ({ ...tab, count: counts[tab.id] }))}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Filter bookings by status"
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-end gap-3">
          <AdminSearchField
            value={query}
            onChange={setQuery}
            placeholder="Search guest, reference or item…"
            className="w-full sm:w-72"
          />
          <SelectField
            aria-label="Filter by booking type"
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value as TypeFilter)
            }
            className="w-full sm:w-44"
          >
            <option value="all">All types</option>
            <option value="stay">Stay</option>
            <option value="package">Package</option>
            <option value="event">Event</option>
          </SelectField>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            iconLeft={<AdminIcon name="download" className="h-3.5 w-3.5" />}
            onClick={() => toast.info("Export is not connected yet.")}
          >
            Export
          </Button>
          <Button
            variant="primary"
            size="sm"
            iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
            onClick={() => setNewOpen(true)}
          >
            New booking
          </Button>
        </div>
      </div>

      <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        <AdminDataTable
          columns={columns}
          rows={filtered}
          getRowKey={(booking) => booking.id}
          emptyTitle="No bookings match your filters"
          emptyDescription="Try a different status, booking type or search term."
          emptyIcon="calendar"
          emptyAction={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab("all");
                setTypeFilter("all");
                setQuery("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="type-body-sm text-on-surface-variant">
          Showing {filtered.length} of {bookings.length} bookings
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled>
            Next
          </Button>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Booking ${selected.reference}` : "Booking"}
        description={
          selected
            ? `Created ${formatIsoDate(selected.createdAt, "d MMM yyyy")}`
            : undefined
        }
        width="md"
        footer={
          selected ? (
            <>
              <Button
                variant="ghost"
                size="md"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>
              {selected.status === "pending" ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => updateBookingStatus(selected.id, "confirmed")}
                >
                  Confirm booking
                </Button>
              ) : null}
              {selected.status === "confirmed" ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => updateBookingStatus(selected.id, "completed")}
                >
                  Mark completed
                </Button>
              ) : null}
              {selected.status !== "cancelled" &&
              selected.status !== "completed" ? (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => updateBookingStatus(selected.id, "cancelled")}
                >
                  Cancel booking
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <AdminAvatar name={selected.guestName} size="lg" />
                <div>
                  <p className="type-title-md text-on-surface">
                    {selected.guestName}
                  </p>
                  <p className="type-body-sm text-on-surface-variant">
                    {selected.guestEmail}
                  </p>
                </div>
              </div>
              <AdminStatusBadge status={selected.status} />
            </div>

            <dl className="grid gap-4 rounded-xs border border-outline-variant/60 bg-surface-low p-4 sm:grid-cols-2">
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Booking
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selected.item}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Type
                </dt>
                <dd className="type-body-sm mt-1 capitalize text-on-surface">
                  {selected.type}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Dates
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {formatIsoDate(selected.checkIn)} –{" "}
                  {formatIsoDate(selected.checkOut)}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Guests
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selected.guests}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Amount
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selected.amount > 0
                    ? formatNpr(selected.amount)
                    : "To quote"}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Phone
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selected.guestPhone}
                </dd>
              </div>
            </dl>

            {selected.notes ? (
              <div>
                <p className="type-label-sm uppercase text-on-surface-variant">
                  Notes
                </p>
                <p className="type-body-sm mt-1.5 text-on-surface">
                  {selected.notes}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New booking"
        description="Create a booking draft. This is a UI preview — nothing is saved to the backend yet."
        width="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              onClick={() => setNewOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="new-booking-form"
              variant="primary"
              size="md"
            >
              Create booking
            </Button>
          </>
        }
      >
        <form
          id="new-booking-form"
          onSubmit={handleCreate}
          className="space-y-4"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Guest name"
              name="guestName"
              placeholder="Full name"
              value={form.guestName}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  guestName: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Email"
              name="guestEmail"
              type="email"
              placeholder="guest@example.com"
              value={form.guestEmail}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  guestEmail: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Phone"
              name="guestPhone"
              placeholder="+977 …"
              value={form.guestPhone}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  guestPhone: event.target.value,
                }))
              }
            />
            <SelectField
              label="Booking type"
              name="type"
              value={form.type}
              onChange={(event) => {
                const type = event.target.value as Booking["type"];
                const nextItem =
                  type === "stay"
                    ? villas[0]?.name ?? ""
                    : type === "package"
                      ? defaultPackages[0]?.name ?? ""
                      : events[0]?.title ?? "";
                setForm((current) => ({ ...current, type, item: nextItem }));
              }}
            >
              <option value="stay">Stay</option>
              <option value="package">Package</option>
              <option value="event">Event</option>
            </SelectField>
            <SelectField
              label="Villa, package or event"
              name="item"
              value={form.item}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  item: event.target.value,
                }))
              }
              className="sm:col-span-2"
            >
              {itemOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </SelectField>
            <InputField
              label="Check-in"
              name="checkIn"
              type="date"
              value={form.checkIn}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  checkIn: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Check-out"
              name="checkOut"
              type="date"
              value={form.checkOut}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  checkOut: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Guests"
              name="guests"
              type="number"
              min={1}
              value={form.guests}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  guests: Number(event.target.value) || 1,
                }))
              }
            />
            <TextareaField
              label="Notes"
              name="notes"
              placeholder="Special requests, arrival time, dietary notes…"
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
