"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { TextareaField } from "@/components/ui/TextareaField";
import {
  CheckCircleIcon,
  CheckIcon,
  MailIcon,
  PhoneIcon,
} from "@/components/ui/icons";
import { depositAmount, findVilla, stayNights, villaEstimate } from "@/lib/booking";
import { formatNpr } from "@/lib/format";
import {
  packages as seedPackages,
  villas as fallbackVillas,
  type Package,
  type Villa,
} from "@/lib/content";
import { reservationSchema, type ReservationValues } from "@/lib/validation";
import type { PaymentInitial } from "./PaymentModal";

export type BookingInitial = {
  title?: string;
  villaId?: string;
  packageName?: string;
  arrival?: string;
  departure?: string;
  guests?: number;
  name?: string;
  email?: string;
  phone?: string;
  notes?: string;
  interest?: string;
  type?: "stay" | "package" | "event" | "general";
  availabilitySummary?: string;
  /** "booking" checks live villa availability before allowing a reservation. */
  intent?: "booking" | "enquiry";
};

type AvailabilityResult = {
  available: boolean;
  reason?: string;
  error?: string;
  villa?: { id: string; name: string; rate: number };
  nights?: number;
  total?: number;
  deposit?: number;
};

type BookingModalProps = {
  open: boolean;
  onClose: () => void;
  initial?: BookingInitial;
  packages?: Package[];
  villas?: Villa[];
  onProceedToPayment: (values: PaymentInitial) => void;
};

export function BookingModal({
  open,
  onClose,
  initial,
  packages = seedPackages,
  villas = fallbackVillas,
  onProceedToPayment,
}: BookingModalProps) {
  const formId = useId();
  const packageMode =
    initial?.type === "package" || Boolean(initial?.packageName);
  const isBookingFlow = !packageMode && initial?.intent === "booking";
  const selectedPackage =
    packageMode
      ? (packages.find(
          (item) =>
            item.name === initial?.packageName || item.id === initial?.packageName,
        ) ?? packages[0])
      : undefined;

  const [success, setSuccess] = useState<{
    reference: string;
    values: ReservationValues;
    payment: PaymentInitial;
  } | null>(null);
  const [availability, setAvailability] =
    useState<AvailabilityResult | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReservationValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      name: initial?.name ?? "",
      email: initial?.email ?? "",
      phone: initial?.phone ?? "",
      arrival: initial?.arrival ?? "",
      departure: initial?.departure ?? "",
      guests: initial?.guests ?? 2,
      notes: initial?.notes ?? "",
      interest: initial?.interest ?? selectedPackage?.name ?? "stay",
      villa: packageMode ? "" : (initial?.villaId ?? villas[0]?.id ?? ""),
      package: selectedPackage?.name ?? "",
      type: initial?.type ?? (packageMode ? "package" : "stay"),
    },
  });

  const villaId = watch("villa") || villas[0]?.id || "";
  const arrival = watch("arrival");
  const departure = watch("departure");
  const guests = watch("guests") || 1;
  const selectedVilla = findVilla(villaId, villas);
  const nights = stayNights(arrival, departure);

  const stayEstimate = selectedVilla
    ? villaEstimate(selectedVilla, arrival, departure)
    : { nights: 0, total: 0, deposit: 0 };

  const packageTotal = selectedPackage
    ? selectedPackage.price * (selectedPackage.perPerson ? guests : 1)
    : 0;
  const packageDeposit = depositAmount(packageTotal);
  const total = packageMode ? packageTotal : stayEstimate.total;
  const deposit = packageMode ? packageDeposit : stayEstimate.deposit;

  function onInvalid() {
    toast.error("Please check the highlighted fields.");
  }

  function resetAvailability() {
    setAvailability(null);
    clearErrors("root");
  }

  async function checkAvailability(): Promise<boolean> {
    const values = getValues();
    if (!values.arrival || !values.departure) {
      setError("root", {
        message: "Choose your check-in and check-out dates to check availability.",
      });
      toast.error("Choose your dates first.");
      return false;
    }
    if (values.departure <= values.arrival) {
      setError("departure", {
        type: "manual",
        message: "Departure must be after arrival.",
      });
      toast.error("Check-out must be after check-in.");
      return false;
    }

    const targetVillaId = values.villa || villas[0]?.id || "";
    if (!targetVillaId) {
      setError("root", {
        message: "No villas are available to book right now.",
      });
      toast.error("No villas available", {
        description: "Please contact our hosts so we can help with your stay.",
      });
      return false;
    }
    const targetVilla = findVilla(targetVillaId, villas);
    const targetGuests = Math.max(1, Number(values.guests) || 1);

    setCheckingAvailability(true);
    setAvailability(null);
    clearErrors("root");
    try {
      const response = await publicApiFetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          villaId: targetVillaId,
          arrival: values.arrival,
          departure: values.departure,
          guests: targetGuests,
        }),
      });
      const result = (await response.json()) as AvailabilityResult;
      if (!response.ok) {
        throw new Error(result.error ?? "Could not check availability.");
      }

      setAvailability(result);
      if (!result.available) {
        const reason =
          result.reason ??
          "Those dates are not available. Please try different dates or another villa.";
        setError("root", { message: reason });
        toast.error("Not available for these dates", { description: reason });
        return false;
      }

      const resultNights = result.nights ?? stayNights(values.arrival, values.departure);
      const resultTotal =
        result.total ?? (targetVilla ? resultNights * targetVilla.rate : 0);
      toast.success("Villa available", {
        description: `${result.villa?.name ?? targetVilla?.name ?? "Villa"} · ${resultNights} ${resultNights === 1 ? "night" : "nights"} · ${formatNpr(resultTotal)}`,
      });
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not check availability. Please try again.";
      setError("root", { message });
      toast.error("Availability check failed", { description: message });
      return false;
    } finally {
      setCheckingAvailability(false);
    }
  }

  async function submitEnquiry(values: ReservationValues) {
    if (!values.phone?.trim()) {
      setError("phone", {
        type: "manual",
        message: "Please add a phone number so our host can reach you.",
      });
      toast.error("Please add a phone number.");
      return;
    }

    if (isBookingFlow) {
      const available = await checkAvailability();
      if (!available) return;
    }

    const villaName = packageMode
      ? undefined
      : (findVilla(values.villa, villas)?.name ?? values.villa);
    const payload = {
      ...values,
      phone: values.phone.trim(),
      villa: villaName,
      package: packageMode ? selectedPackage?.name : undefined,
      interest: packageMode
        ? `${selectedPackage?.name ?? "package"} package`
        : `${villaName ?? "Villa"} stay`,
      type: packageMode ? ("package" as const) : ("stay" as const),
      // Enquiries do not hold dates. Only a booking request reserves the stay.
      intent: isBookingFlow ? ("booking" as const) : ("enquiry" as const),
    };

    try {
      const response = await publicApiFetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        error?: string;
        reference?: string;
      };
      if (!response.ok) {
        throw new Error(
          result.error ?? "Something went wrong. Please try again.",
        );
      }

      const payment: PaymentInitial = {
        villaId: packageMode ? (villas[0]?.id ?? "") : values.villa,
        arrival: values.arrival,
        departure: values.departure,
        guests: values.guests,
        name: values.name,
        email: values.email,
        phone: values.phone,
        notes: values.notes,
      };

      setSuccess({
        reference: result.reference ?? "",
        values: payload,
        payment,
      });
      toast.success(isBookingFlow ? "Booking request sent" : "Enquiry sent", {
        description: result.reference
          ? isBookingFlow
            ? `Your booking reference is ${result.reference}. Pay the 30% advance to confirm your stay. Dates are held only after confirmation.`
            : `Your reference is ${result.reference}. No dates are held. Our host will reply within a day.`
          : isBookingFlow
            ? "Pay the 30% advance to confirm your stay. Dates are held only after confirmation."
            : "No dates are held. Our host will reply within one working day.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";
      setError("root", { message });
      toast.error(isBookingFlow ? "Booking not completed" : "Enquiry not sent", {
        description: message,
      });
    }
  }

  async function proceedToPayment(values: ReservationValues) {
    if (!values.phone?.trim()) {
      setError("phone", {
        type: "manual",
        message: "Please add a phone number so our host can reach you.",
      });
      toast.error("Please add a phone number.");
      return;
    }
    if (isBookingFlow && !availability?.available) {
      const available = await checkAvailability();
      if (!available) return;
    }
    onProceedToPayment({
      villaId: values.villa || villas[0]?.id || "",
      arrival: values.arrival,
      departure: values.departure,
      guests: values.guests,
      name: values.name,
      email: values.email,
      phone: values.phone,
      notes: values.notes,
    });
  }

  const title = success
    ? isBookingFlow
      ? "Booking requested"
      : "Enquiry received"
    : (initial?.title ??
      (packageMode ? "Book a package" : "Plan your stay"));
  const description = success
    ? isBookingFlow
      ? "Your booking request is pending. Pay the 30% advance to confirm your stay. Dates are only held after confirmation."
      : "Our host will reply within one working day."
    : (initial?.availabilitySummary
        ? "Great news — your dates look good. Complete your details to hold them."
        : packageMode
          ? "Tell us a little about your plans and we will tailor the package for you."
          : isBookingFlow
            ? "Choose your villa and dates, check live availability, then reserve your stay."
            : "Tell us a little about your plans and we will be in touch within a day.");

  const dateError = errors.arrival?.message ?? errors.departure?.message;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      width="md"
      footer={
        success ? (
          <>
            <Button variant="outline" size="md" onClick={onClose}>
              Close
            </Button>
            {isBookingFlow ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  onProceedToPayment(success.payment);
                }}
              >
                Pay 30% Advance
              </Button>
            ) : packageMode ? (
              <Button variant="primary" size="md" onClick={onClose}>
                Done
              </Button>
            ) : null}
          </>
        ) : (
          <>
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            {packageMode ? (
              <Button
                type="submit"
                form={formId}
                variant="primary"
                size="md"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Sending…" : "Send Package Enquiry"}
              </Button>
            ) : isBookingFlow ? (
              availability?.available ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    disabled={isSubmitting || checkingAvailability}
                    onClick={handleSubmit(submitEnquiry, onInvalid)}
                  >
                    {isSubmitting ? "Reserving…" : "Reserve now"}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    disabled={isSubmitting || checkingAvailability}
                    onClick={handleSubmit(proceedToPayment, onInvalid)}
                  >
                    Pay 30% Advance
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={checkingAvailability || isSubmitting}
                  onClick={() => void checkAvailability()}
                >
                  {checkingAvailability
                    ? "Checking availability…"
                    : availability
                      ? "Check again"
                      : "Check availability"}
                </Button>
              )
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={isSubmitting}
                onClick={handleSubmit(submitEnquiry, onInvalid)}
              >
                {isSubmitting ? "Sending…" : "Send Enquiry"}
              </Button>
            )}
          </>
        )
      }
    >
      {success ? (
        <div className="space-y-5">
          <div
            className="flex flex-col items-center gap-4 py-4 text-center"
            role="status"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CheckIcon className="h-7 w-7" />
            </span>
            <p className="type-body-md max-w-sm text-on-surface-variant">
              {isBookingFlow ? (
                <>
                  Thank you, {success.values.name}. We have received your booking
                  request for the{" "}
                  {findVilla(success.values.villa, villas)?.name ??
                    success.values.villa}{" "}
                  for your dates. Pay the 30% advance to confirm your stay.
                  Until we confirm it, other guests can also request these
                  dates.
                </>
              ) : (
                <>
                  Thank you, {success.values.name}. We have noted your plans
                  {success.values.package
                    ? ` for the ${success.values.package} package`
                    : ""}{" "}
                  and will write to you shortly with availability and a warm
                  welcome. Your enquiry does not reserve any dates.
                </>
              )}
            </p>
            {success.reference ? (
              <p className="type-label-sm tabular-nums uppercase text-on-surface-variant">
                Reference {success.reference}
              </p>
            ) : null}
          </div>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <dl className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <dt className="type-body-sm text-on-surface-variant">
                  {success.values.package ? "Package" : "Villa"}
                </dt>
                <dd className="type-label-md text-right text-on-surface">
                  {success.values.package ??
                    (findVilla(success.values.villa, villas)?.name ??
                      success.values.villa)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="type-body-sm text-on-surface-variant">Dates</dt>
                <dd className="type-label-md text-right text-on-surface tabular-nums">
                  {success.values.arrival} → {success.values.departure}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="type-body-sm text-on-surface-variant">
                  Guests
                </dt>
                <dd className="type-label-md text-on-surface">
                  {success.values.guests}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <form
          id={formId}
          onSubmit={handleSubmit(submitEnquiry, onInvalid)}
          className="space-y-5"
          noValidate
        >
          {initial?.availabilitySummary ? (
            <div className="flex items-start gap-3 rounded-xs border border-primary/25 bg-primary/5 p-4">
              <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <p className="type-body-sm text-on-surface">
                {initial.availabilitySummary}
              </p>
            </div>
          ) : null}

          {packageMode && selectedPackage ? (
            <div className="flex items-center justify-between gap-4 rounded-xs border border-secondary/25 bg-secondary/5 p-4">
              <div>
                <p className="type-label-sm uppercase text-secondary">
                  Selected package
                </p>
                <p className="type-title-md mt-1 text-on-surface">
                  {selectedPackage.name}
                </p>
                <p className="type-body-sm text-on-surface-variant">
                  {selectedPackage.unit}
                </p>
              </div>
              <p className="font-sans text-[26px] leading-none font-medium text-on-surface tabular-nums">
                {formatNpr(packageTotal)}
              </p>
            </div>
          ) : (
            <SelectField
              label="Villa"
              error={errors.villa?.message}
              {...register("villa", { onChange: resetAvailability })}
            >
              {villas.length === 0 ? (
                <option value="">No villas available</option>
              ) : (
                villas.map((villa) => (
                  <option key={villa.id} value={villa.id}>
                    {villa.name} · {formatNpr(villa.rate)} / night
                  </option>
                ))
              )}
            </SelectField>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <InputField
              id="booking-name"
              label="Full Name"
              placeholder="Ananya Sharma"
              autoComplete="name"
              error={errors.name?.message}
              {...register("name")}
            />
            <InputField
              id="booking-email"
              type="email"
              label="Email"
              placeholder="you@example.com"
              autoComplete="email"
              icon={<MailIcon className="h-4 w-4" />}
              error={errors.email?.message}
              {...register("email")}
            />
            <InputField
              id="booking-phone"
              type="tel"
              label="Phone / WhatsApp"
              placeholder="+977 98XXXXXXXX"
              autoComplete="tel"
              icon={<PhoneIcon className="h-4 w-4" />}
              error={errors.phone?.message}
              {...register("phone")}
            />
            <SelectField
              id="booking-guests"
              label="Guests"
              error={errors.guests?.message}
              {...register("guests", {
                valueAsNumber: true,
                onChange: resetAvailability,
              })}
            >
              {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </SelectField>
          </div>

          <DateRangePicker
            from={arrival}
            to={departure}
            error={dateError}
            disabled={isSubmitting}
            onChange={({ from, to }) => {
              setValue("arrival", from ?? "", {
                shouldValidate: true,
                shouldDirty: true,
              });
              setValue("departure", to ?? "", {
                shouldValidate: true,
                shouldDirty: true,
              });
              resetAvailability();
            }}
          />

          {isBookingFlow && availability?.available ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xs border border-primary/25 bg-primary/5 p-4"
            >
              <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <p className="type-body-sm text-on-surface">
                <span className="font-semibold">
                  {availability.villa?.name ?? selectedVilla?.name ?? "Villa"}{" "}
                  is available
                </span>{" "}
                for {availability.nights ?? nights}{" "}
                {(availability.nights ?? nights) === 1 ? "night" : "nights"} from{" "}
                {formatNpr(availability.total ?? total)}. Pay the 30% advance to
                confirm, or reserve now and we will follow up.
              </p>
            </div>
          ) : null}

          {isBookingFlow && availability && !availability.available ? (
            <div
              role="alert"
              className="rounded-xs border border-error/30 bg-error-container px-4 py-3"
            >
              <p className="type-body-sm text-on-error-container">
                {availability.reason ??
                  "Those dates are not available. Please try different dates or another villa."}
              </p>
            </div>
          ) : null}

          <TextareaField
            id="booking-notes"
            label="Notes"
            rows={3}
            placeholder="Anything we should know — dietary needs, a quiet corner, a celebration?"
            error={errors.notes?.message}
            {...register("notes")}
          />

          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <div className="flex items-center justify-between gap-4">
              <span className="type-label-md uppercase text-on-surface-variant">
                Estimated {packageMode ? "package" : "stay"} total
              </span>
              <span className="font-sans text-[26px] leading-none font-medium text-on-surface tabular-nums">
                {total > 0 ? formatNpr(total) : "—"}
              </span>
            </div>
            <p className="type-body-sm mt-2 text-on-surface-variant">
              {packageMode && selectedPackage
                ? `${selectedPackage.unit}${
                    selectedPackage.perPerson ? ` · ${guests} guests` : ""
                  }`
                : nights > 0 && selectedVilla
                  ? `${selectedVilla.name} · ${nights} ${nights === 1 ? "night" : "nights"} · ${guests} guests`
                  : "Select your dates to see an estimate."}
            </p>
            {total > 0 && !packageMode ? (
              <div className="mt-3 flex items-center justify-between gap-4 border-t border-outline-variant/50 pt-3">
                <span className="type-body-sm text-on-surface-variant">
                  30% advance deposit
                </span>
                <span className="type-label-md text-primary tabular-nums">
                  {formatNpr(deposit)}
                </span>
              </div>
            ) : null}
            {isBookingFlow && !availability?.available ? (
              <p className="type-body-sm mt-3 text-on-surface-variant">
                Availability is checked before your booking can be submitted.
              </p>
            ) : null}
          </div>

          {errors.root?.message ? (
            <p
              role="alert"
              className="rounded-xs border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
            >
              {errors.root.message}
            </p>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
