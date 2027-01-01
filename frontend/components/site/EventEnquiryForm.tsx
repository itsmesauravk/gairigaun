"use client";

import { publicApiFetch } from "@/lib/api/backend";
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
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { eventTypes } from "@/lib/content";
import { interpolateCopy } from "@/lib/site-config/copy";
import { whatsappUrl } from "@/lib/site-config/url";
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
  const website = useWebsiteConfig();
  const copy = website.sections.events;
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
      const response = await publicApiFetch("/api/event-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as {
        error?: string;
        reference?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? copy.errorFallback);
      }
      setSuccess({ reference: result.reference ?? "", values });
      toast.success(copy.toastSuccessTitle, {
        description: result.reference
          ? interpolateCopy(copy.toastSuccessReference, {
              reference: result.reference,
            })
          : copy.toastSuccessDescription,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : copy.errorFallback;
      setError("root", { message });
      toast.error(copy.toastErrorTitle, { description: message });
    }
  }

  if (success) {
    const waMessage = interpolateCopy(copy.whatsappMessage, {
      site: website.shortName,
      reference: success.reference,
      eventType: success.values.eventType,
      date: success.values.date,
      guests: success.values.guests,
      name: success.values.name,
    });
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
              {copy.successTitle}
            </h3>
            <p className="type-body-md mt-2 max-w-md text-on-surface-variant">
              {interpolateCopy(copy.successDescription, {
                name: success.values.name,
                eventType: success.values.eventType.toLowerCase(),
              })}
            </p>
          </div>
          <dl className="w-full space-y-2 rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">
                {copy.referenceLabel}
              </dt>
              <dd className="type-label-md text-on-surface tabular-nums">
                {success.reference || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">
                {copy.eventLabel}
              </dt>
              <dd className="type-label-md text-right text-on-surface">
                {success.values.eventType}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">
                {copy.dateLabel}
              </dt>
              <dd className="type-label-md text-on-surface tabular-nums">
                {success.values.date}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="type-body-sm text-on-surface-variant">
                {copy.guestsSummaryLabel}
              </dt>
              <dd className="type-label-md text-on-surface">
                {success.values.guests}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            <Button
              href={whatsappUrl(website, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              size="md"
              iconLeft={<WhatsAppIcon className="h-4 w-4" />}
            >
              {copy.continueWhatsAppLabel}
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
              {copy.planAnotherLabel}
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
      <p className="type-label-md uppercase text-secondary">
        {copy.enquiryEyebrow}
      </p>
      <h3 className="type-headline-sm mt-2 text-on-surface">
        {copy.enquiryTitle}
      </h3>
      <p className="type-body-sm mt-2 text-on-surface-variant">
        {copy.enquiryDescription}
      </p>

      <form
        id={formId}
        onSubmit={handleSubmit(onSubmit, () =>
          toast.error(copy.formValidationError),
        )}
        className="mt-6 space-y-5"
        noValidate
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            id="event-type"
            label={copy.eventTypeLabel}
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
            label={copy.preferredDateLabel}
            error={errors.date?.message}
            {...register("date")}
          />
          <InputField
            id="event-guests"
            type="number"
            min={1}
            max={1000}
            label={copy.guestsLabel}
            placeholder={copy.guestsPlaceholder}
            error={errors.guests?.message}
            {...register("guests", { valueAsNumber: true })}
          />
          <InputField
            id="event-organisation"
            label={copy.organisationLabel}
            placeholder={copy.organisationPlaceholder}
            error={errors.organisation?.message}
            {...register("organisation")}
          />
          <InputField
            id="event-name"
            label={copy.nameLabel}
            placeholder={copy.namePlaceholder}
            autoComplete="name"
            error={errors.name?.message}
            {...register("name")}
          />
          <InputField
            id="event-phone"
            type="tel"
            label={copy.phoneLabel}
            placeholder={copy.phonePlaceholder}
            autoComplete="tel"
            icon={<PhoneIcon className="h-4 w-4" />}
            error={errors.phone?.message}
            {...register("phone")}
          />
          <InputField
            id="event-email"
            type="email"
            label={copy.emailLabel}
            placeholder={copy.emailPlaceholder}
            autoComplete="email"
            icon={<MailIcon className="h-4 w-4" />}
            error={errors.email?.message}
            className="sm:col-span-2"
            {...register("email")}
          />
          <TextareaField
            id="event-notes"
            label={copy.notesLabel}
            rows={3}
            placeholder={copy.notesPlaceholder}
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
          {isSubmitting ? copy.submittingLabel : copy.submitLabel}
        </Button>
      </form>
    </div>
  );
}
