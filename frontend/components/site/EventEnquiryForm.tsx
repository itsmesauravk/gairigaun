"use client";

import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { TextareaField } from "@/components/ui/TextareaField";
import {
  CheckIcon,
  MailIcon,
  PhoneIcon,
  SendIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { eventTypes, whatsappUrl } from "@/lib/content";
import {
  eventEnquirySchema,
  type EventEnquiryValues,
} from "@/lib/validation";

export type EventEnquiryPrefill = {
  eventType: string;
  date: string;
  notes: string;
  nonce: number;
};

export function EventEnquiryForm({
  prefill,
}: {
  prefill: EventEnquiryPrefill | null;
}) {
  const formId = useId();
  const [success, setSuccess] = useState<{
    reference: string;
    values: EventEnquiryValues;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventEnquiryValues>({
    resolver: zodResolver(eventEnquirySchema),
    defaultValues: {
      eventType: prefill?.eventType ?? eventTypes[0],
      date: prefill?.date ?? "",
      guests: 10,
      organisation: "",
      name: "",
      phone: "",
      email: "",
      notes: prefill?.notes ?? "",
    },
  });

  useEffect(() => {
    if (!prefill) return;
    const node = document.getElementById("event-enquiry");
    node?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [prefill]);

  async function onSubmit(values: EventEnquiryValues) {
    try {
      const response = await fetch("/api/event-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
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
      setSuccess({ reference: result.reference ?? "", values });
      toast.success("Event enquiry sent", {
        description: result.reference
          ? `Your reference is ${result.reference}. Our events team will reply within a day.`
          : "Our events team will reply within one working day.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";
      setError("root", { message });
      toast.error("Event enquiry not sent", { description: message });
    }
  }

  if (success) {
    const waMessage = `Namaste Gairigaun! I've sent an event enquiry (${success.reference}) for ${success.values.eventType} on ${success.values.date} for ${success.values.guests} guests. My name is ${success.values.name}.`;
    return (
      <div
        id="event-enquiry"
        className="scroll-mt-28 rounded-xs border border-outline-variant/60 bg-surface-lowest p-6 shadow-soft md:p-8"
      >
        <div
          className="flex flex-col items-start gap-5"
          role="status"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckIcon className="h-7 w-7" />
          </span>
          <div>
            <h3 className="type-headline-sm text-on-surface">
              Event enquiry received
            </h3>
            <p className="type-body-md mt-2 max-w-md text-on-surface-variant">
              Thank you, {success.values.name}. Our events team will write to
              you within one working day with ideas and availability for your{" "}
              {success.values.eventType.toLowerCase()}.
            </p>
          </div>
          <dl className="w-full space-y-2 rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">Reference</dt>
              <dd className="type-label-md text-on-surface tabular-nums">
                {success.reference || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">Event</dt>
              <dd className="type-label-md text-right text-on-surface">
                {success.values.eventType}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">Date</dt>
              <dd className="type-label-md text-on-surface tabular-nums">
                {success.values.date}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">Guests</dt>
              <dd className="type-label-md text-on-surface">
                {success.values.guests}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            <Button
              href={whatsappUrl(waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              size="md"
              iconLeft={<WhatsAppIcon className="h-4 w-4" />}
            >
              Continue on WhatsApp
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setSuccess(null);
                reset({
                  eventType: eventTypes[0],
                  date: "",
                  guests: 10,
                  organisation: "",
                  name: "",
                  phone: "",
                  email: "",
                  notes: "",
                });
              }}
            >
              Plan another event
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id="event-enquiry"
      className="scroll-mt-28 rounded-xs border border-outline-variant/60 bg-surface-lowest p-6 shadow-soft md:p-8"
    >
      <p className="type-label-md uppercase text-secondary">Event enquiry</p>
      <h3 className="type-headline-sm mt-2 text-on-surface">
        Let&apos;s plan your gathering
      </h3>
      <p className="type-body-sm mt-2 text-on-surface-variant">
        Tell us a little about your event and our team will reply with ideas,
        menus and availability.
      </p>

      <form
        id={formId}
        onSubmit={handleSubmit(onSubmit, () =>
          toast.error("Please check the highlighted fields."),
        )}
        className="mt-6 space-y-5"
        noValidate
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            id="event-type"
            label="Event type"
            error={errors.eventType?.message}
            {...register("eventType")}
          >
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </SelectField>
          <InputField
            id="event-date"
            type="date"
            label="Preferred date"
            error={errors.date?.message}
            {...register("date")}
          />
          <InputField
            id="event-guests"
            type="number"
            min={1}
            max={1000}
            label="Estimated guests"
            placeholder="20"
            error={errors.guests?.message}
            {...register("guests", { valueAsNumber: true })}
          />
          <InputField
            id="event-organisation"
            label="Organisation"
            placeholder="Company, school or group (optional)"
            error={errors.organisation?.message}
            {...register("organisation")}
          />
          <InputField
            id="event-name"
            label="Your name"
            placeholder="Ananya Sharma"
            autoComplete="name"
            error={errors.name?.message}
            {...register("name")}
          />
          <InputField
            id="event-phone"
            type="tel"
            label="Phone / WhatsApp"
            placeholder="+977 98XXXXXXXX"
            autoComplete="tel"
            icon={<PhoneIcon className="h-4 w-4" />}
            error={errors.phone?.message}
            {...register("phone")}
          />
          <InputField
            id="event-email"
            type="email"
            label="Email"
            placeholder="you@example.com"
            autoComplete="email"
            icon={<MailIcon className="h-4 w-4" />}
            error={errors.email?.message}
            className="sm:col-span-2"
            {...register("email")}
          />
          <TextareaField
            id="event-notes"
            label="Notes"
            rows={3}
            placeholder="Theme, menu preferences, accommodation needs, timings…"
            error={errors.notes?.message}
            className="sm:col-span-2"
            {...register("notes")}
          />
        </div>

        {errors.root?.message ? (
          <p
            role="alert"
            className="rounded-xs border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
          >
            {errors.root.message}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isSubmitting}
          iconRight={<SendIcon className="h-4 w-4" />}
          className="w-full sm:w-auto"
        >
          {isSubmitting ? "Sending…" : "Send event enquiry"}
        </Button>
      </form>
    </div>
  );
}
