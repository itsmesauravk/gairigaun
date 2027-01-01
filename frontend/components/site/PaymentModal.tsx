"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, addDays, parseISO } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import {
  CheckIcon,
  CreditCardIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { depositAmount, findVilla, stayNights } from "@/lib/booking";
import { formatNpr } from "@/lib/format";
import { villas as fallbackVillas, type Villa } from "@/lib/content";
import {
  paymentFormSchema,
  type PaymentFormValues,
} from "@/lib/validation";
import { cn } from "@/lib/cn";

export type PaymentInitial = {
  villaId?: string;
  arrival?: string;
  departure?: string;
  guests?: number;
  name?: string;
  email?: string;
  phone?: string;
  notes?: string;
};

type PaymentReceipt = {
  reference: string;
  villa: string;
  villaId: string;
  arrival: string;
  departure: string;
  guests: number;
  nights: number;
  total: number;
  deposit: number;
  method: "card" | "esewa" | "khalti";
  paymentDetail: string;
  paidAt: string;
};

const methodOptions = [
  {
    id: "card" as const,
    label: "Card",
    hint: "Visa / Mastercard",
    icon: CreditCardIcon,
  },
  {
    id: "esewa" as const,
    label: "eSewa",
    hint: "Mobile wallet",
    icon: SmartphoneIcon,
  },
  {
    id: "khalti" as const,
    label: "Khalti",
    hint: "Mobile wallet",
    icon: WalletIcon,
  },
];

function methodLabel(method: PaymentReceipt["method"]) {
  if (method === "esewa") return "eSewa";
  if (method === "khalti") return "Khalti";
  return "Card";
}

export function PaymentModal({
  open,
  onClose,
  initial,
  villas = fallbackVillas,
}: {
  open: boolean;
  onClose: () => void;
  initial?: PaymentInitial;
  villas?: Villa[];
}) {
  const formId = useId();
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);

  const defaults = {
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    villaId: initial?.villaId ?? villas[0]?.id ?? "",
    arrival:
      initial?.arrival ?? format(addDays(new Date(), 7), "yyyy-MM-dd"),
    departure:
      initial?.departure ?? format(addDays(new Date(), 9), "yyyy-MM-dd"),
    guests: initial?.guests ?? 2,
    method: "card" as const,
    cardNumber: "",
    expiry: "",
    cvc: "",
    walletId: "",
    notes: initial?.notes,
  };

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: defaults,
  });

  const villaId = watch("villaId");
  const arrival = watch("arrival");
  const departure = watch("departure");
  const guests = watch("guests") || 1;
  const method = watch("method");
  const selectedVilla = findVilla(villaId, villas);
  const nights = stayNights(arrival, departure);
  const total = selectedVilla ? nights * selectedVilla.rate : 0;
  const deposit = depositAmount(total);
  const dateError = errors.arrival?.message ?? errors.departure?.message;

  async function onSubmit(values: PaymentFormValues) {
    const detail =
      values.method === "card"
        ? `Card ending ${(values.cardNumber ?? "").replace(/\s/g, "").slice(-4)}`
        : `${methodLabel(values.method)} wallet ending ${(values.walletId ?? "").replace(/\s/g, "").slice(-4)}`;

    try {
      const response = await publicApiFetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          villaId: values.villaId,
          arrival: values.arrival,
          departure: values.departure,
          guests: values.guests,
          method: values.method,
          paymentDetail: detail,
          notes: values.notes,
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        receipt?: PaymentReceipt;
      };
      if (!response.ok || !result.receipt) {
        throw new Error(
          result.error ?? "We could not process your advance. Please try again.",
        );
      }
      setReceipt(result.receipt);
      toast.success("Advance received", {
        description: `Your booking reference is ${result.receipt.reference}.`,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "We could not process your advance. Please try again.";
      setError("root", { message });
      toast.error("Payment not completed", { description: message });
    }
  }

  const cardNumberRegistration = register("cardNumber");
  const expiryRegistration = register("expiry");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={receipt ? "Advance received" : "Reserve & pay advance"}
      description={
        receipt
          ? "Your booking is held. Our host will contact you within 2 hours to confirm."
          : "Secure your villa with a 30% advance. This is a demo checkout — no real charge is made."
      }
      width="md"
      footer={
        receipt ? (
          <Button variant="primary" size="md" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              size="md"
              disabled={isSubmitting || deposit === 0}
            >
              {isSubmitting
                ? "Processing…"
                : deposit > 0
                  ? `Pay ${formatNpr(deposit)} advance`
                  : "Pay advance"}
            </Button>
          </>
        )
      }
    >
      {receipt ? (
        <div className="space-y-5">
          <div
            className="flex flex-col items-center gap-3 py-2 text-center"
            role="status"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CheckIcon className="h-7 w-7" />
            </span>
            <p className="type-body-md max-w-sm text-on-surface-variant">
              Thank you — your 30% advance has been received and your villa is
              provisionally held. Our host will contact you within 2 hours.
            </p>
            <p className="type-label-sm tabular-nums uppercase text-on-surface-variant">
              Reference {receipt.reference}
            </p>
          </div>

          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-5">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Villa
                </dt>
                <dd className="type-title-md mt-1 text-on-surface">
                  {receipt.villa}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Dates
                </dt>
                <dd className="type-title-md mt-1 text-on-surface tabular-nums">
                  {format(parseISO(receipt.arrival), "d MMM")} –{" "}
                  {format(parseISO(receipt.departure), "d MMM yyyy")}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Guests & nights
                </dt>
                <dd className="type-title-md mt-1 text-on-surface">
                  {receipt.guests} {receipt.guests === 1 ? "guest" : "guests"} ·{" "}
                  {receipt.nights} {receipt.nights === 1 ? "night" : "nights"}
                </dd>
              </div>
              <div>
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Payment method
                </dt>
                <dd className="type-title-md mt-1 text-on-surface">
                  {receipt.paymentDetail}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="type-label-sm uppercase text-on-surface-variant">
                  Paid today
                </dt>
                <dd className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-sans text-[32px] leading-none font-medium text-primary tabular-nums">
                    {formatNpr(receipt.deposit)}
                  </span>
                  <span className="type-body-sm text-on-surface-variant">
                    advance of {formatNpr(receipt.total)} total
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <p className="type-body-sm text-on-surface-variant">
            Balance of {formatNpr(receipt.total - receipt.deposit)} is payable
            on arrival. A receipt has been recorded and our team will reach out
            at the contact details you provided.
          </p>
        </div>
      ) : (
        <form
          id={formId}
          onSubmit={handleSubmit(onSubmit, () =>
            toast.error("Please check the highlighted fields."),
          )}
          className="space-y-6"
          noValidate
        >
          <section className="space-y-4">
            <h3 className="type-label-md uppercase text-secondary">
              1 · Stay details
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                id="payment-villa"
                label="Villa"
                error={errors.villaId?.message}
                {...register("villaId")}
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
              <SelectField
                id="payment-guests"
                label="Guests"
                error={errors.guests?.message}
                {...register("guests", { valueAsNumber: true })}
              >
                {Array.from({ length: 8 }, (_, index) => index + 1).map(
                  (count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? "Guest" : "Guests"}
                    </option>
                  ),
                )}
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
              }}
            />

            <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
              <div className="flex items-center justify-between gap-4">
                <span className="type-label-md uppercase text-on-surface-variant">
                  Estimated total
                </span>
                <span className="font-sans text-[24px] leading-none font-medium text-on-surface tabular-nums">
                  {total > 0 ? formatNpr(total) : "—"}
                </span>
              </div>
              <p className="type-body-sm mt-2 text-on-surface-variant">
                {selectedVilla && nights > 0
                  ? `${selectedVilla.name} · ${nights} ${nights === 1 ? "night" : "nights"} · ${guests} ${guests === 1 ? "guest" : "guests"}`
                  : "Choose your dates to see the advance due."}
              </p>
              <div className="mt-3 flex items-center justify-between gap-4 border-t border-outline-variant/50 pt-3">
                <span className="type-body-sm font-bold text-on-surface-variant uppercase">
                  30% advance due today
                </span>
                <span className="font-sans text-[24px] leading-none font-medium text-primary tabular-nums">
                  {deposit > 0 ? formatNpr(deposit) : "—"}
                </span>
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-outline-variant/50 pt-5">
            <h3 className="type-label-md uppercase text-secondary">
              2 · Guest details
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                id="payment-name"
                label="Full Name"
                placeholder="Ananya Sharma"
                autoComplete="name"
                error={errors.name?.message}
                {...register("name")}
              />
              <InputField
                id="payment-email"
                type="email"
                label="Email"
                placeholder="you@example.com"
                autoComplete="email"
                icon={<MailIcon className="h-4 w-4" />}
                error={errors.email?.message}
                {...register("email")}
              />
              <InputField
                id="payment-phone"
                type="tel"
                label="Phone / WhatsApp"
                placeholder="+977 98XXXXXXXX"
                autoComplete="tel"
                icon={<PhoneIcon className="h-4 w-4" />}
                error={errors.phone?.message}
                className="sm:col-span-2"
                {...register("phone")}
              />
            </div>
          </section>

          <section className="space-y-4 border-t border-outline-variant/50 pt-5">
            <div className="flex items-start justify-between gap-4">
              <h3 className="type-label-md uppercase text-secondary">
                3 · Payment method
              </h3>
              <span className="type-label-sm inline-flex items-center gap-1.5 text-on-surface-variant">
                <ShieldCheckIcon className="h-4 w-4 text-primary" />
                Demo · secure
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Payment method"
              className="grid gap-3 sm:grid-cols-3"
            >
              {methodOptions.map((option) => {
                const Icon = option.icon;
                const active = method === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setValue("method", option.id, { shouldDirty: true });
                      clearErrors();
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-xs border px-4 py-3 text-left transition-all duration-150",
                      active
                        ? "border-primary bg-primary/5 shadow-soft"
                        : "border-outline-variant bg-surface-lowest hover:border-primary/50",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5 shrink-0",
                        active ? "text-primary" : "text-outline",
                      )}
                    />
                    <span>
                      <span className="type-label-md block uppercase text-on-surface">
                        {option.label}
                      </span>
                      <span className="type-body-sm block text-on-surface-variant">
                        {option.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {method === "card" ? (
              <div className="grid gap-4 sm:grid-cols-[1fr_7rem_5.5rem]">
                <InputField
                  id="payment-card"
                  label="Card number"
                  placeholder="4242 4242 4242 4242"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  error={errors.cardNumber?.message}
                  {...cardNumberRegistration}
                  onChange={(event) => {
                    const formatted = event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 16)
                      .replace(/(\d{4})(?=\d)/g, "$1 ");
                    event.target.value = formatted;
                    cardNumberRegistration.onChange(event);
                  }}
                />
                <InputField
                  id="payment-expiry"
                  label="Expiry"
                  placeholder="MM/YY"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  maxLength={5}
                  error={errors.expiry?.message}
                  {...expiryRegistration}
                  onChange={(event) => {
                    const digits = event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 4);
                    event.target.value =
                      digits.length > 2
                        ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                        : digits;
                    expiryRegistration.onChange(event);
                  }}
                />
                <InputField
                  id="payment-cvc"
                  label="CVC"
                  placeholder="123"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  maxLength={4}
                  error={errors.cvc?.message}
                  {...register("cvc")}
                />
              </div>
            ) : (
              <InputField
                id="payment-wallet"
                label={`${method === "esewa" ? "eSewa" : "Khalti"} mobile number`}
                placeholder="98XXXXXXXX"
                inputMode="numeric"
                error={errors.walletId?.message}
                {...register("walletId")}
              />
            )}

            <p className="type-body-sm text-on-surface-variant">
              Demo checkout only — card and wallet details are validated on this
              page and never sent in full.
            </p>
          </section>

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
