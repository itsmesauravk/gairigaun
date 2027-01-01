"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "@/components/ui/AppLink";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { TextareaField } from "@/components/ui/TextareaField";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import {
  getBookingPublicLink,
  getEnquiryPublicLink,
} from "@/lib/admin/booking-links";
import type {
  Booking,
  BookingStatus,
  EventEnquiryRecord,
  PaymentRecord,
  PackageRecord,
  SiteEventRecord,
  VillaRecord,
} from "@/lib/admin/types";
import {
  defaultPackages as fallbackPackages,
  events as fallbackEvents,
  villas as fallbackVillas,
} from "@/lib/content";
import { formatIsoDate, formatNpr } from "@/lib/format";
import { AdminAvatar } from "./AdminAvatar";
import { AdminBookingsCalendar } from "./AdminBookingsCalendar";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminEmptyState } from "./AdminEmptyState";
import { AdminIcon } from "./AdminIcon";
import { AdminSearchField } from "./AdminSearchField";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";

type TabId = "all" | BookingStatus;
type TypeFilter = "all" | Booking["type"];
export type BookingsSectionId =
  | "bookings"
  | "enquiries"
  | "payments"
  | "calendar";

const tabs: { id: TabId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "rejected", label: "Rejected" },
];

const enquiryStatusTone = {
  pending: "secondary",
  contacted: "primary",
  closed: "neutral",
} as const;

type ItemOption = { id: string; name: string };

const emptyForm = {
  guestName: "",
  guestEmail: "",
  guestPhone: "",
  type: "stay" as Booking["type"],
  item: "",
  checkIn: "",
  checkOut: "",
  guests: 2,
  amount: 0,
  notes: "",
  adminNotes: "",
};

function escapeCsv(value: unknown): string {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminBookingsView({
  currentUser,
  lockedSection,
}: {
  currentUser: AuthUser;
  lockedSection?: BookingsSectionId;
}) {
  const canCreateBooking = hasPermission(currentUser, "bookings.create");
  const canUpdateBookings = hasPermission(currentUser, "bookings.update");
  const canCancelBookings = hasPermission(currentUser, "bookings.cancel");
  const [section, setSection] = useState<BookingsSectionId>(
    lockedSection ?? "bookings",
  );

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [adminNotesDraft, setAdminNotesDraft] = useState("");
  const [savingAdminNotes, setSavingAdminNotes] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [villaOptions, setVillaOptions] = useState<ItemOption[]>(() =>
    fallbackVillas.map((item) => ({ id: item.id, name: item.name })),
  );
  const [packageOptions, setPackageOptions] = useState<ItemOption[]>(() =>
    fallbackPackages.map((item) => ({ id: item.id, name: item.name })),
  );
  const [eventOptions, setEventOptions] = useState<ItemOption[]>(() =>
    fallbackEvents.map((item) => ({ id: item.id, name: item.title })),
  );

  const [enquiries, setEnquiries] = useState<EventEnquiryRecord[]>([]);
  const [loadingEnquiries, setLoadingEnquiries] = useState(true);
  const [enquiriesError, setEnquiriesError] = useState<string | null>(null);
  const [updatingEnquiryId, setUpdatingEnquiryId] = useState<string | null>(
    null,
  );
  const [selectedEnquiry, setSelectedEnquiry] =
    useState<EventEnquiryRecord | null>(null);

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentsTotal, setPaymentsTotal] = useState(0);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  async function fetchBookings() {
    try {
      const data = await adminFetch<{
        bookings: Booking[];
        total: number;
      }>("bookings?limit=200");
      setBookings(data.bookings);
      setBookingsTotal(data.total);
    } catch (error) {
      const message = getAdminErrorMessage(error, "Could not load bookings.");
      setBookingsError(message);
      toast.error(message);
    } finally {
      setLoadingBookings(false);
    }
  }

  function retryBookings() {
    setLoadingBookings(true);
    setBookingsError(null);
    void fetchBookings();
  }

  function handleSectionChange(id: string) {
    const next = id as BookingsSectionId;
    setSection(next);
    if (next === "enquiries") void loadEnquiries();
    if (next === "payments") void loadPayments();
  }

  async function loadEnquiries() {
    setLoadingEnquiries(true);
    setEnquiriesError(null);
    try {
      const data = await adminFetch<{
        enquiries: EventEnquiryRecord[];
      }>("event-enquiries?limit=200");
      setEnquiries(data.enquiries);
    } catch (error) {
      const message = getAdminErrorMessage(
        error,
        "Could not load event enquiries.",
      );
      setEnquiriesError(message);
      toast.error(message);
    } finally {
      setLoadingEnquiries(false);
    }
  }

  async function loadPayments() {
    setLoadingPayments(true);
    setPaymentsError(null);
    try {
      const data = await adminFetch<{
        payments: PaymentRecord[];
        total?: number;
      }>("payments?limit=200");
      setPayments(data.payments);
      setPaymentsTotal(data.total ?? data.payments.length);
    } catch (error) {
      const message = getAdminErrorMessage(error, "Could not load payments.");
      setPaymentsError(message);
      toast.error(message);
    } finally {
      setLoadingPayments(false);
    }
  }

  useEffect(() => {
    let active = true;
    adminFetch<{ bookings: Booking[]; total: number }>("bookings?limit=200")
      .then((data) => {
        if (!active) return;
        setBookings(data.bookings);
        setBookingsTotal(data.total);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getAdminErrorMessage(error, "Could not load bookings.");
        setBookingsError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoadingBookings(false);
      });
    void loadEnquiries();
    if (lockedSection !== "calendar") {
      void loadPayments();
      void Promise.allSettled([
        adminFetch<VillaRecord[]>("villas"),
        adminFetch<{ packages: PackageRecord[] }>("packages"),
        adminFetch<{ events: SiteEventRecord[] }>("events"),
      ]).then(([villasResult, packagesResult, eventsResult]) => {
        if (!active) return;
        if (villasResult.status === "fulfilled" && villasResult.value.length) {
          setVillaOptions(
            villasResult.value
              .filter((item) => item.status === "published")
              .map((item) => ({ id: item.id, name: item.name })),
          );
        }
        if (
          packagesResult.status === "fulfilled" &&
          packagesResult.value.packages.length
        ) {
          setPackageOptions(
            packagesResult.value.packages
              .filter((item) => item.active)
              .map((item) => ({ id: item.id, name: item.name })),
          );
        }
        if (
          eventsResult.status === "fulfilled" &&
          eventsResult.value.events.length
        ) {
          setEventOptions(
            eventsResult.value.events
              .filter((item) => item.status === "published")
              .map((item) => ({ id: item.id, name: item.title })),
          );
        }
      });
    }
    return () => {
      active = false;
    };
  }, [lockedSection]);

  const counts = useMemo(() => {
    const result: Record<TabId, number> = {
      all: bookingsTotal || bookings.length,
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      rejected: 0,
    };
    for (const booking of bookings) result[booking.status] += 1;
    return result;
  }, [bookings, bookingsTotal]);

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

  const itemOptions =
    form.type === "stay"
      ? villaOptions
      : form.type === "package"
        ? packageOptions
        : form.type === "event"
          ? eventOptions
          : [];

  function openNewBooking() {
    const defaultType: Booking["type"] = "stay";
    setForm({
      ...emptyForm,
      type: defaultType,
      item: villaOptions[0]?.name ?? "",
    });
    setNewOpen(true);
  }

  function openBooking(booking: Booking) {
    setAdminNotesDraft(booking.adminNotes ?? "");
    setSelected(booking);
  }

  async function saveAdminNotes() {
    if (!selected) return;
    setSavingAdminNotes(true);
    try {
      const updated = await adminFetch<Booking>(`bookings/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({ adminNotes: adminNotesDraft.trim() }),
      });
      setBookings((items) =>
        items.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelected(updated);
      setAdminNotesDraft(updated.adminNotes ?? "");
      toast.success("Admin notes saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save the admin notes."),
      );
    } finally {
      setSavingAdminNotes(false);
    }
  }

  async function updateBookingStatus(id: string, status: BookingStatus) {
    setUpdatingId(id);
    try {
      const updated = await adminFetch<Booking>(
        status === "cancelled"
          ? `bookings/${id}/cancel`
          : `bookings/${id}/status`,
        status === "cancelled"
          ? { method: "PATCH" }
          : { method: "PATCH", body: JSON.stringify({ status }) },
      );
      setBookings((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      setSelected((current) =>
        current && current.id === id ? updated : current,
      );
      const labels: Record<BookingStatus, string> = {
        pending: "marked as pending",
        confirmed: "confirmed",
        completed: "marked as completed",
        cancelled: "cancelled",
        rejected: "rejected",
      };
      toast.success(`Booking ${labels[status]}.`);
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the booking."),
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !form.guestName.trim() ||
      !form.guestEmail.trim() ||
      !form.checkIn ||
      !form.checkOut ||
      !form.item.trim()
    ) {
      toast.error("Please complete the guest, email, item and date fields.");
      return;
    }
    if (form.checkOut < form.checkIn) {
      toast.error("Check-out must be on or after check-in.");
      return;
    }

    setCreating(true);
    const optionList =
      form.type === "stay"
        ? villaOptions
        : form.type === "package"
          ? packageOptions
          : form.type === "event"
            ? eventOptions
            : [];
    const matched = optionList.find((option) => option.name === form.item);

    try {
      const created = await adminFetch<Booking>("bookings", {
        method: "POST",
        body: JSON.stringify({
          guestName: form.guestName.trim(),
          guestEmail: form.guestEmail.trim(),
          guestPhone: form.guestPhone.trim() || undefined,
          type: form.type,
          item: form.item.trim(),
          checkIn: form.checkIn,
          checkOut: form.checkOut,
          guests: Math.max(1, Math.round(Number(form.guests) || 1)),
          amount: Math.max(0, Math.round(Number(form.amount) || 0)),
          notes: form.notes.trim() || undefined,
          adminNotes: form.adminNotes.trim() || undefined,
          ...(form.type === "stay" && matched ? { villaId: matched.id } : {}),
          ...(form.type === "package" && matched
            ? { packageId: matched.id }
            : {}),
          ...(form.type === "event" && matched ? { eventId: matched.id } : {}),
        }),
      });
      setBookings((items) => [created, ...items]);
      setBookingsTotal((total) => total + 1);
      setActiveTab("all");
      setQuery("");
      setTypeFilter("all");
      setForm(emptyForm);
      setNewOpen(false);
      toast.success(`Booking ${created.reference} created.`);
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not create the booking."));
    } finally {
      setCreating(false);
    }
  }

  async function updateEnquiryStatus(
    id: string,
    status: EventEnquiryRecord["status"],
  ) {
    setUpdatingEnquiryId(id);
    try {
      const updated = await adminFetch<EventEnquiryRecord>(
        `event-enquiries/${id}/status`,
        { method: "PATCH", body: JSON.stringify({ status }) },
      );
      setEnquiries((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      setSelectedEnquiry((current) =>
        current && current.id === id ? updated : current,
      );
      toast.success(`Enquiry marked as ${status}.`);
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the enquiry."),
      );
    } finally {
      setUpdatingEnquiryId(null);
    }
  }

  function exportBookings() {
    if (!filtered.length) {
      toast.info("There are no bookings to export.");
      return;
    }
    downloadCsv(
      "gairigaun-bookings.csv",
      [
        [
          "Reference",
          "Guest",
          "Email",
          "Phone",
          "Item",
          "Type",
          "Check-in",
          "Check-out",
          "Guests",
          "Amount",
          "Deposit",
          "Paid",
          "Status",
          "Admin notes",
          "Created",
        ],
        ...filtered.map((booking) => [
          booking.reference,
          booking.guestName,
          booking.guestEmail,
          booking.guestPhone,
          booking.item,
          booking.type,
          booking.checkIn,
          booking.checkOut,
          booking.guests,
          booking.amount,
          booking.deposit ?? 0,
          booking.amountPaid ?? 0,
          booking.status,
          booking.adminNotes ?? "",
          booking.createdAt,
        ]),
      ],
    );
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
          {booking.intent === "enquiry" ? (
            <p className="type-label-sm mt-1 uppercase text-secondary">
              Enquiry · no dates held
            </p>
          ) : null}
          {booking.adminNotes ? (
            <p className="type-label-sm mt-1 uppercase text-secondary">
              Admin note added
            </p>
          ) : null}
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
          onClick={() => openBooking(booking)}
          iconLeft={<AdminIcon name="eye" className="h-3.5 w-3.5" />}
        >
          View
        </Button>
      ),
    },
  ];

  const enquiryColumns: AdminColumn<EventEnquiryRecord>[] = [
    {
      key: "reference",
      header: "Reference",
      render: (enquiry) => (
        <span className="type-label-sm uppercase text-on-surface-variant">
          {enquiry.reference}
        </span>
      ),
    },
    {
      key: "guest",
      header: "Contact",
      render: (enquiry) => (
        <div>
          <p className="type-label-md text-on-surface">{enquiry.name}</p>
          <p className="type-body-sm text-on-surface-variant">
            {enquiry.email}
          </p>
          <p className="type-body-sm text-on-surface-variant">
            {enquiry.phone}
          </p>
        </div>
      ),
    },
    {
      key: "event",
      header: "Event",
      render: (enquiry) => (
        <div>
          <p className="type-body-sm text-on-surface">{enquiry.eventType}</p>
          <p className="type-label-sm mt-0.5 uppercase text-outline">
            {formatIsoDate(enquiry.date, "d MMM yyyy")} · {enquiry.guests}{" "}
            guests
          </p>
          {enquiry.organisation ? (
            <p className="type-body-sm text-on-surface-variant">
              {enquiry.organisation}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (enquiry) => (
        <Badge tone={enquiryStatusTone[enquiry.status]}>
          {enquiry.status.charAt(0).toUpperCase() + enquiry.status.slice(1)}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (enquiry) => (
        <div className="flex flex-wrap justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedEnquiry(enquiry)}
            iconLeft={<AdminIcon name="eye" className="h-3.5 w-3.5" />}
          >
            View
          </Button>
          {canUpdateBookings && enquiry.status === "pending" ? (
            <Button
              variant="outline"
              size="sm"
              disabled={updatingEnquiryId === enquiry.id}
              onClick={() => void updateEnquiryStatus(enquiry.id, "contacted")}
            >
              Mark contacted
            </Button>
          ) : null}
          {canUpdateBookings && enquiry.status !== "closed" ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={updatingEnquiryId === enquiry.id}
              onClick={() => void updateEnquiryStatus(enquiry.id, "closed")}
            >
              Close
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const paymentColumns: AdminColumn<PaymentRecord>[] = [
    {
      key: "reference",
      header: "Reference",
      render: (payment) => (
        <span className="type-label-sm uppercase text-on-surface-variant">
          {payment.reference}
        </span>
      ),
    },
    {
      key: "guest",
      header: "Guest",
      render: (payment) => (
        <div>
          <p className="type-label-md text-on-surface">{payment.name}</p>
          <p className="type-body-sm text-on-surface-variant">
            {payment.email}
          </p>
        </div>
      ),
    },
    {
      key: "villa",
      header: "Stay",
      render: (payment) => (
        <div>
          <p className="type-body-sm text-on-surface">{payment.villa}</p>
          <p className="type-label-sm mt-0.5 uppercase text-outline">
            {formatIsoDate(payment.arrival, "d MMM")} –{" "}
            {formatIsoDate(payment.departure, "d MMM yyyy")} ·{" "}
            {payment.nights} night{payment.nights === 1 ? "" : "s"}
          </p>
        </div>
      ),
    },
    {
      key: "deposit",
      header: "Deposit",
      align: "right",
      render: (payment) => (
        <div>
          <p className="type-body-sm text-on-surface">
            {formatNpr(payment.deposit)}
          </p>
          <p className="type-label-sm uppercase text-outline">
            of {formatNpr(payment.total)}
          </p>
        </div>
      ),
    },
    {
      key: "method",
      header: "Method",
      render: (payment) => (
        <div>
          <p className="type-body-sm capitalize text-on-surface">
            {payment.method}
          </p>
          <p className="type-label-sm uppercase text-outline">
            {payment.paymentDetail}
          </p>
        </div>
      ),
    },
    {
      key: "paidAt",
      header: "Paid",
      render: (payment) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {formatIsoDate(payment.paidAt, "d MMM yyyy")}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {!lockedSection ? (
        <AdminTabs
          variant="pill"
          tabs={[
            { id: "bookings", label: "Bookings", count: bookingsTotal },
            {
              id: "payments",
              label: "Payments",
              count: paymentsTotal || payments.length,
            },
          ]}
          value={section === "payments" ? "payments" : "bookings"}
          onChange={handleSectionChange}
          ariaLabel="Bookings workspace sections"
        />
      ) : null}

      {section === "bookings" ? (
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
                <option value="general">General</option>
              </SelectField>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                iconLeft={<AdminIcon name="download" className="h-3.5 w-3.5" />}
                onClick={exportBookings}
              >
                Export
              </Button>
              {canCreateBooking ? (
                <Button
                  variant="primary"
                  size="sm"
                  iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                  onClick={openNewBooking}
                >
                  New booking
                </Button>
              ) : null}
            </div>
          </div>

          <div
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
          >
            {loadingBookings ? (
              <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
                <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                <span className="type-body-sm">Loading bookings…</span>
              </div>
            ) : bookingsError ? (
              <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
                <AdminEmptyState
                  icon="calendar"
                  title="Could not load bookings"
                  description={bookingsError}
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={retryBookings}
                    >
                      Try again
                    </Button>
                  }
                />
              </div>
            ) : (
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
            )}
          </div>

          <p className="type-body-sm text-on-surface-variant">
            Showing {filtered.length} of {bookingsTotal || bookings.length}{" "}
            bookings
          </p>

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
                  {canUpdateBookings && selected.status === "pending" ? (
                    <Button
                      variant="primary"
                      size="md"
                      disabled={updatingId === selected.id}
                      onClick={() =>
                        void updateBookingStatus(selected.id, "confirmed")
                      }
                    >
                      Confirm booking
                    </Button>
                  ) : null}
                  {canUpdateBookings && selected.status === "confirmed" ? (
                    <Button
                      variant="primary"
                      size="md"
                      disabled={updatingId === selected.id}
                      onClick={() =>
                        void updateBookingStatus(selected.id, "completed")
                      }
                    >
                      Mark completed
                    </Button>
                  ) : null}
                  {canCancelBookings &&
                  selected.status !== "cancelled" &&
                  selected.status !== "rejected" &&
                  selected.status !== "completed" ? (
                    <Button
                      variant="outline"
                      size="md"
                      disabled={updatingId === selected.id}
                      onClick={() =>
                        void updateBookingStatus(selected.id, "cancelled")
                      }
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
                  <div className="flex flex-wrap items-center gap-2">
                    {selected.intent === "enquiry" ? (
                      <Badge tone="secondary">Enquiry · dates not held</Badge>
                    ) : null}
                    <AdminStatusBadge status={selected.status} />
                  </div>
                </div>

                <dl className="grid gap-4 rounded-xs border border-outline-variant/60 bg-surface-low p-4 sm:grid-cols-2">
                  <div>
                    <dt className="type-label-sm uppercase text-on-surface-variant">
                      Booking
                    </dt>
                    <dd className="type-body-sm mt-1 text-on-surface">
                      <span>{selected.item}</span>
                      {getBookingPublicLink(selected) ? (
                        <Link
                          href={getBookingPublicLink(selected)!.href}
                          target="_blank"
                          rel="noreferrer"
                          className="type-label-sm ml-2 inline-flex items-center gap-1 uppercase text-primary underline-offset-4 hover:underline"
                        >
                          {getBookingPublicLink(selected)!.label}
                          <AdminIcon
                            name="external"
                            className="h-3.5 w-3.5"
                          />
                        </Link>
                      ) : null}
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
                      {selected.guestPhone || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="type-label-sm uppercase text-on-surface-variant">
                      Deposit
                    </dt>
                    <dd className="type-body-sm mt-1 text-on-surface">
                      {selected.deposit ? formatNpr(selected.deposit) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="type-label-sm uppercase text-on-surface-variant">
                      Paid
                    </dt>
                    <dd className="type-body-sm mt-1 text-on-surface">
                      {selected.amountPaid
                        ? formatNpr(selected.amountPaid)
                        : "—"}
                    </dd>
                  </div>
                </dl>

                {selected.notes ? (
                  <div>
                    <p className="type-label-sm uppercase text-on-surface-variant">
                      Guest notes
                    </p>
                    <p className="type-body-sm mt-1.5 text-on-surface">
                      {selected.notes}
                    </p>
                  </div>
                ) : null}

                <div className="rounded-xs border border-secondary/25 bg-secondary/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="type-label-sm uppercase text-secondary">
                        Admin notes
                      </p>
                      <p className="type-body-sm mt-0.5 text-on-surface-variant">
                        Internal only — never shown to guests.
                      </p>
                    </div>
                    <Badge tone="secondary">Admin only</Badge>
                  </div>
                  {canUpdateBookings ? (
                    <>
                      <TextareaField
                        name="adminNotes"
                        aria-label="Admin notes"
                        placeholder="e.g. 50% paid, balance due on arrival…"
                        value={adminNotesDraft}
                        onChange={(event) =>
                          setAdminNotesDraft(event.target.value)
                        }
                        className="mt-3"
                      />
                      <div className="mt-3 flex justify-end">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={
                            savingAdminNotes ||
                            adminNotesDraft.trim() ===
                              (selected.adminNotes ?? "").trim()
                          }
                          onClick={() => void saveAdminNotes()}
                        >
                          {savingAdminNotes ? "Saving…" : "Save admin notes"}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="type-body-sm mt-3 whitespace-pre-wrap text-on-surface">
                      {selected.adminNotes || "No admin notes yet."}
                    </p>
                  )}
                </div>
              </div>
            ) : null}
          </Modal>

          <Modal
            open={newOpen}
            onClose={() => {
              if (!creating) setNewOpen(false);
            }}
            title="New booking"
            description="Create a booking or enquiry record for a guest."
            width="lg"
            footer={
              <>
                <Button
                  variant="outline"
                  size="md"
                  disabled={creating}
                  onClick={() => setNewOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="new-booking-form"
                  variant="primary"
                  size="md"
                  disabled={creating}
                >
                  {creating ? "Creating…" : "Create booking"}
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
                        ? villaOptions[0]?.name ?? ""
                        : type === "package"
                          ? packageOptions[0]?.name ?? ""
                          : type === "event"
                            ? eventOptions[0]?.name ?? ""
                            : "General enquiry";
                    setForm((current) => ({ ...current, type, item: nextItem }));
                  }}
                >
                  <option value="stay">Stay</option>
                  <option value="package">Package</option>
                  <option value="event">Event</option>
                  <option value="general">General enquiry</option>
                </SelectField>
                {form.type === "general" ? (
                  <InputField
                    label="Enquiry item"
                    name="item"
                    value={form.item}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        item: event.target.value,
                      }))
                    }
                    className="sm:col-span-2"
                    required
                  />
                ) : (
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
                    {itemOptions.length === 0 ? (
                      <option value="">No options available</option>
                    ) : null}
                    {itemOptions.map((option) => (
                      <option key={option.id} value={option.name}>
                        {option.name}
                      </option>
                    ))}
                  </SelectField>
                )}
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
                <InputField
                  label="Amount (NPR, optional)"
                  name="amount"
                  type="number"
                  min={0}
                  step={500}
                  value={form.amount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      amount: Number(event.target.value) || 0,
                    }))
                  }
                />
                <TextareaField
                  label="Guest notes"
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
                <TextareaField
                  label="Admin notes (internal)"
                  name="adminNotes"
                  placeholder="e.g. 50% paid, balance due on arrival…"
                  hint="Only visible to admins, never shown to guests."
                  value={form.adminNotes}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      adminNotes: event.target.value,
                    }))
                  }
                  className="sm:col-span-2"
                />
              </div>
            </form>
          </Modal>
        </div>
      ) : null}

      {section === "calendar" ? (
        <AdminBookingsCalendar
          bookings={bookings}
          enquiries={enquiries}
          loading={loadingBookings || loadingEnquiries}
          onOpenBooking={openBooking}
          onOpenEnquiry={setSelectedEnquiry}
        />
      ) : null}

      {section === "enquiries" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="type-body-sm text-on-surface-variant">
              Event enquiries submitted from the client site.
            </p>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<AdminIcon name="refresh" className="h-3.5 w-3.5" />}
              onClick={() => void loadEnquiries()}
            >
              Refresh
            </Button>
          </div>
          {loadingEnquiries ? (
            <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
              <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
              <span className="type-body-sm">Loading event enquiries…</span>
            </div>
          ) : enquiriesError ? (
            <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
              <AdminEmptyState
                icon="inbox"
                title="Could not load event enquiries"
                description={enquiriesError}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadEnquiries()}
                  >
                    Try again
                  </Button>
                }
              />
            </div>
          ) : (
            <AdminDataTable
              columns={enquiryColumns}
              rows={enquiries}
              getRowKey={(enquiry) => enquiry.id}
              emptyTitle="No event enquiries yet"
              emptyDescription="Submissions from the events form will appear here."
              emptyIcon="inbox"
            />
          )}
        </div>
      ) : null}

      <Modal
        open={Boolean(selectedEnquiry)}
        onClose={() => setSelectedEnquiry(null)}
        title={
          selectedEnquiry
            ? `Enquiry ${selectedEnquiry.reference}`
            : "Event enquiry"
        }
        description={
          selectedEnquiry
            ? `Submitted ${formatIsoDate(selectedEnquiry.createdAt, "d MMM yyyy, HH:mm")}`
            : undefined
        }
        width="md"
        footer={
          selectedEnquiry ? (
            <>
              <Button
                variant="ghost"
                size="md"
                onClick={() => setSelectedEnquiry(null)}
              >
                Close
              </Button>
              {canUpdateBookings && selectedEnquiry.status === "pending" ? (
                <Button
                  variant="primary"
                  size="md"
                  disabled={updatingEnquiryId === selectedEnquiry.id}
                  onClick={() =>
                    void updateEnquiryStatus(selectedEnquiry.id, "contacted")
                  }
                >
                  Mark contacted
                </Button>
              ) : null}
              {canUpdateBookings && selectedEnquiry.status !== "closed" ? (
                <Button
                  variant="outline"
                  size="md"
                  disabled={updatingEnquiryId === selectedEnquiry.id}
                  onClick={() =>
                    void updateEnquiryStatus(selectedEnquiry.id, "closed")
                  }
                >
                  Close enquiry
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selectedEnquiry ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="type-title-md text-on-surface">
                  {selectedEnquiry.name}
                </p>
                <p className="type-body-sm text-on-surface-variant">
                  {selectedEnquiry.email} · {selectedEnquiry.phone}
                </p>
              </div>
              <Badge tone={enquiryStatusTone[selectedEnquiry.status]}>
                {selectedEnquiry.status.charAt(0).toUpperCase() +
                  selectedEnquiry.status.slice(1)}
              </Badge>
            </div>

            <dl className="grid gap-4 rounded-xs border border-outline-variant/60 bg-surface-low p-4 sm:grid-cols-2">
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Event type
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selectedEnquiry.eventType}
                  <Link
                    href={getEnquiryPublicLink().href}
                    target="_blank"
                    rel="noreferrer"
                    className="type-label-sm ml-2 inline-flex items-center gap-1 uppercase text-primary underline-offset-4 hover:underline"
                  >
                    {getEnquiryPublicLink().label}
                    <AdminIcon name="external" className="h-3.5 w-3.5" />
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Requested date
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {formatIsoDate(selectedEnquiry.date, "EEEE, d MMM yyyy")}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Guests
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selectedEnquiry.guests}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Organisation
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selectedEnquiry.organisation || "—"}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Email
                </dt>
                <dd className="type-body-sm mt-1 break-all text-on-surface">
                  {selectedEnquiry.email}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Phone
                </dt>
                <dd className="type-body-sm mt-1 text-on-surface">
                  {selectedEnquiry.phone}
                </dd>
              </div>
            </dl>

            <div>
              <p className="type-label-sm uppercase text-on-surface-variant">
                Enquiry notes
              </p>
              <p className="type-body-sm mt-1.5 whitespace-pre-wrap text-on-surface">
                {selectedEnquiry.notes || "No notes provided."}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {section === "payments" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="type-body-sm text-on-surface-variant">
              Advance payments recorded through the booking checkout.
            </p>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<AdminIcon name="refresh" className="h-3.5 w-3.5" />}
              onClick={() => void loadPayments()}
            >
              Refresh
            </Button>
          </div>
          {loadingPayments ? (
            <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
              <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
              <span className="type-body-sm">Loading payments…</span>
            </div>
          ) : paymentsError ? (
            <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
              <AdminEmptyState
                icon="wallet"
                title="Could not load payments"
                description={paymentsError}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadPayments()}
                  >
                    Try again
                  </Button>
                }
              />
            </div>
          ) : (
            <AdminDataTable
              columns={paymentColumns}
              rows={payments}
              getRowKey={(payment) => payment.id}
              emptyTitle="No payments recorded yet"
              emptyDescription="Guest advance payments will appear here."
              emptyIcon="wallet"
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
