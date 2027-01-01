"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  MapPinIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import {
  EventEnquiryForm,
  type EventEnquiryPrefill,
} from "@/components/site/EventEnquiryForm";
import {
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";
import { cn } from "@/lib/cn";
import type { EventItem } from "@/lib/content";
import { formatIsoDate } from "@/lib/format";
import { interpolateCopy } from "@/lib/site-config/copy";
import { whatsappUrl } from "@/lib/site-config/url";

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_UPCOMING_EVENTS = 3;

type EventRange = "7d" | "1m" | "3m";

export function Events({
  showViewMore = true,
}: {
  showViewMore?: boolean;
}) {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  const enabled = configReady && website.features.events;
  const copy = website.sections.events;
  const [todayIso, setTodayIso] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [month, setMonth] = useState(() =>
    startOfMonth(parseISO("2027-01-01")),
  );
  const [range, setRange] = useState<EventRange>("3m");
  const [selectedDate, setSelectedDate] = useState("");
  const [prefill, setPrefill] = useState<EventEnquiryPrefill | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    publicApiFetch("/api/events", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { events?: EventItem[] } | EventItem[] | null) => {
        if (cancelled) return;
        const currentIso = format(new Date(), "yyyy-MM-dd");
        setTodayIso(currentIso);
        const nextEvents = Array.isArray(data)
          ? data
          : Array.isArray(data?.events)
            ? data.events
            : null;
        if (!nextEvents) {
          setEvents([]);
          setMonth(startOfMonth(parseISO(currentIso)));
          return;
        }
        const upcoming = nextEvents
          .filter((event) => event.date >= currentIso)
          .sort((a, b) => a.date.localeCompare(b.date));
        setEvents(nextEvents);
        setSelectedDate("");
        setMonth(
          startOfMonth(
            parseISO(upcoming[0]?.date ?? currentIso),
          ),
        );
      })
      .catch(() => {
        // Leave events empty if the API is unavailable.
        if (!cancelled) {
          const currentIso = format(new Date(), "yyyy-MM-dd");
          setTodayIso(currentIso);
          setEvents([]);
          setMonth(startOfMonth(parseISO(currentIso)));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const upcomingEvents = useMemo(
    () =>
      [...events]
        .filter((event) => !todayIso || event.date >= todayIso)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, todayIso],
  );

  const eventDateCounts = useMemo(() => {
    const counts = new Map<string, number>();
    upcomingEvents.forEach((event) => {
      counts.set(event.date, (counts.get(event.date) ?? 0) + 1);
    });
    return counts;
  }, [upcomingEvents]);

  const rangeCutoff = useMemo(() => {
    if (!todayIso) return null;
    const base = parseISO(todayIso);
    if (range === "7d") return format(addDays(base, 7), "yyyy-MM-dd");
    if (range === "1m") return format(addMonths(base, 1), "yyyy-MM-dd");
    return format(addMonths(base, 3), "yyyy-MM-dd");
  }, [range, todayIso]);

  const rangeEvents = useMemo(
    () =>
      upcomingEvents.filter(
        (event) => !rangeCutoff || event.date <= rangeCutoff,
      ),
    [rangeCutoff, upcomingEvents],
  );

  const selectedDateEvents = useMemo(
    () =>
      selectedDate
        ? upcomingEvents.filter((event) => event.date === selectedDate)
        : [],
    [selectedDate, upcomingEvents],
  );

  const visibleEvents = (
    selectedDate ? selectedDateEvents : rangeEvents
  ).slice(0, MAX_UPCOMING_EVENTS);

  const hasSelectedDate = Boolean(selectedDate);
  const heading = hasSelectedDate
    ? selectedDateEvents.length > 0
      ? interpolateCopy(copy.selectedDateHeading, {
          date: formatIsoDate(selectedDate, "d MMMM yyyy"),
        })
      : copy.noEventsForDateHeading
    : upcomingEvents.length === 0
      ? copy.emptyHeading
      : rangeEvents.length === 0
        ? copy.noEventsInRangeHeading
        : copy.upcomingHeading;

  const rangeOptions: { id: EventRange; label: string }[] = [
    { id: "7d", label: copy.filter7DaysLabel },
    { id: "1m", label: copy.filter1MonthLabel },
    { id: "3m", label: copy.filter3MonthsLabel },
  ];

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 0 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 0 }),
      }),
    [month],
  );

  function changeMonth(delta: number) {
    setMonth((current) => addMonths(current, delta));
    setSelectedDate("");
  }

  function selectDate(date: string) {
    setSelectedDate((current) => (current === date ? "" : date));
  }

  function enquireFor(event: EventItem) {
    setPrefill((previous) => ({
      eventType: event.enquiryType,
      date: event.date,
      notes: interpolateCopy(copy.enquiryNotesTemplate, {
        title: event.title,
        date: formatIsoDate(event.date),
      }),
      nonce: (previous?.nonce ?? 0) + 1,
    }));
  }

  if (!enabled) return null;

  return (
    <Section tone="surface" id="events">
      <Reveal>
        <SectionHeading
          eyebrow={copy.eyebrow}
          title={copy.title}
          description={copy.description}
        />
      </Reveal>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[0.92fr_1.08fr]">
        {/* Calendar */}
        <Reveal>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="type-label-md uppercase text-secondary">
                  {copy.calendarLabel}
                </p>
                <h3 className="type-headline-sm mt-1 text-on-surface tabular-nums">
                  {format(month, "MMMM yyyy")}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => changeMonth(-1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant transition-colors duration-150 hover:border-primary hover:text-primary"
                >
                  <ChevronLeftIcon className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => changeMonth(1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant transition-colors duration-150 hover:border-primary hover:text-primary"
                >
                  <ChevronRightIcon className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div
              className="mt-6 grid grid-cols-7 gap-1"
              role="group"
              aria-label={`Calendar for ${format(month, "MMMM yyyy")}`}
            >
              {weekDays.map((day) => (
                <span
                  key={day}
                  className="type-label-sm py-2 text-center uppercase text-outline"
                >
                  {day.slice(0, 1)}
                  <span className="sr-only">{day.slice(1)}</span>
                </span>
              ))}
              {days.map((day) => {
                const iso = format(day, "yyyy-MM-dd");
                const inMonth = isSameMonth(day, month);
                const eventCount = eventDateCounts.get(iso) ?? 0;
                const selected = selectedDate === iso;
                if (!inMonth) {
                  return (
                    <span
                      key={iso}
                      aria-hidden
                      className="type-body-sm flex aspect-square items-center justify-center text-outline/35"
                    >
                      {format(day, "d")}
                    </span>
                  );
                }
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => selectDate(iso)}
                    aria-label={`${format(day, "d MMMM yyyy")}${
                      eventCount > 0
                        ? `, ${eventCount} ${eventCount === 1 ? copy.eventSingular : copy.eventPlural}`
                        : ""
                    }`}
                    aria-pressed={selected}
                    className={cn(
                      "type-body-sm relative flex aspect-square items-center justify-center rounded-full tabular-nums transition-all duration-150",
                      selected && eventCount > 0
                        ? "bg-primary font-bold text-on-primary shadow-soft"
                        : eventCount > 0
                          ? "bg-primary/10 font-bold text-primary hover:bg-primary/20"
                          : "text-on-surface hover:bg-surface-container",
                    )}
                  >
                    {format(day, "d")}
                    {eventCount > 0 ? (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute bottom-1 h-1 w-1 rounded-full",
                          selected ? "bg-secondary-container" : "bg-secondary",
                        )}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-outline-variant/50 pt-4">
              <p className="type-body-sm text-on-surface-variant">
                {selectedDate
                  ? `${copy.selectedDatePrefix} · ${formatIsoDate(selectedDate, "d MMMM yyyy")}`
                  : copy.chooseDatePrompt}
              </p>
              <div className="flex items-center gap-3">
                {selectedDate ? (
                  <button
                    type="button"
                    onClick={() => setSelectedDate("")}
                    className="type-label-sm uppercase text-primary underline-offset-4 transition-colors duration-150 hover:underline"
                  >
                    {copy.clearFilterLabel}
                  </button>
                ) : null}
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  <span className="type-label-sm uppercase text-on-surface-variant">
                    {copy.eventDayLabel}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Event list */}
        <Reveal delay={0.08}>
          <div className="mb-5 space-y-2">
            <p className="type-label-sm uppercase text-on-surface-variant">
              {copy.filterLabel}
            </p>
            <div
              role="group"
              aria-label={copy.filterLabel}
              className="flex flex-wrap gap-2"
            >
              {rangeOptions.map((option) => {
                const active = !selectedDate && range === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setRange(option.id);
                      setSelectedDate("");
                    }}
                    className={cn(
                      "type-label-md inline-flex items-center rounded-full border px-4 py-2 uppercase transition-all duration-150 ease-out",
                      active
                        ? "border-primary bg-primary text-on-primary shadow-soft"
                        : "border-outline-variant bg-transparent text-on-surface-variant hover:border-primary/60 hover:text-primary",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <h3 className="type-title-lg text-on-surface">{heading}</h3>
            <span className="type-label-sm uppercase text-on-surface-variant">
              {visibleEvents.length}{" "}
              {visibleEvents.length === 1
                ? copy.eventSingular
                : copy.eventPlural}
            </span>
          </div>

          {hasSelectedDate && selectedDateEvents.length === 0 ? (
            <div className="mt-4 rounded-xs border border-dashed border-outline-variant bg-surface-low p-8 text-center">
              <MapPinIcon className="mx-auto h-7 w-7 text-primary/70" />
              <p className="type-title-md mt-3 text-on-surface">
                {copy.noEventsForDateHeading}
              </p>
              <p className="type-body-sm mt-1 text-on-surface-variant">
                {copy.noEventsForDateDescription}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setSelectedDate("")}
              >
                {copy.clearFilterLabel}
              </Button>
            </div>
          ) : visibleEvents.length > 0 ? (
            <div className="mt-4 space-y-4">
              {visibleEvents.map((event) => {
                const date = parseISO(event.date);
                const selected = selectedDate === event.date;
                return (
                  <article
                    key={event.id}
                    id={`event-${event.id}`}
                    className={cn(
                      "scroll-mt-28 rounded-xs border bg-surface-lowest p-5 transition-all duration-200 sm:p-6",
                      selected
                        ? "border-primary/50 shadow-soft"
                        : "border-outline-variant/60 hover:border-primary/35",
                    )}
                  >
                    <div className="flex flex-col gap-5 sm:flex-row">
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xs bg-primary/8 text-primary">
                        <span className="font-serif text-[26px] leading-none font-medium tabular-nums">
                          {format(date, "d")}
                        </span>
                        <span className="type-label-sm mt-1 uppercase">
                          {format(date, "MMM")}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="type-label-sm uppercase text-secondary">
                            {event.category}
                          </span>
                          <span className="type-label-sm inline-flex items-center gap-1.5 text-on-surface-variant">
                            <ClockIcon className="h-3.5 w-3.5" />
                            {event.time}
                          </span>
                        </div>
                        <h4 className="type-headline-sm mt-1.5 text-on-surface">
                          {event.title}
                        </h4>
                        <p className="type-body-sm mt-2 text-on-surface-variant">
                          {event.description}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          {event.price ? (
                            <span className="type-label-md text-on-surface tabular-nums">
                              {event.price}
                            </span>
                          ) : (
                            <span />
                          )}
                          <div className="flex flex-wrap items-center gap-3">
                            <a
                              href={whatsappUrl(
                                website,
                                interpolateCopy(copy.eventWhatsappMessage, {
                                  site: website.shortName,
                                  title: event.title,
                                  date: formatIsoDate(event.date),
                                }),
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="type-label-md inline-flex items-center gap-1.5 uppercase text-on-surface-variant transition-colors duration-150 hover:text-primary"
                            >
                              <WhatsAppIcon className="h-4 w-4" />
                              {copy.whatsappLabel}
                            </a>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => enquireFor(event)}
                            >
                              {copy.enquireLabel}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : upcomingEvents.length > 0 ? (
            <div className="mt-4 rounded-xs border border-dashed border-outline-variant bg-surface-low p-8 text-center">
              <MapPinIcon className="mx-auto h-7 w-7 text-primary/70" />
              <p className="type-title-md mt-3 text-on-surface">
                {copy.noEventsInRangeHeading}
              </p>
              <p className="type-body-sm mt-1 text-on-surface-variant">
                {copy.noEventsInRangeDescription}
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-xs border border-dashed border-outline-variant bg-surface-low p-8 text-center">
              <MapPinIcon className="mx-auto h-7 w-7 text-primary/70" />
              <p className="type-title-md mt-3 text-on-surface">
                {copy.emptyHeading}
              </p>
              <p className="type-body-sm mt-1 text-on-surface-variant">
                {copy.emptyDescription}
              </p>
            </div>
          )}
        </Reveal>
      </div>

      {showViewMore ? (
        <Reveal className="mt-10 flex justify-center">
          <Button
            href="/events"
            variant="outline"
            size="md"
            iconRight={<ArrowRightIcon className="h-4 w-4" />}
          >
            View more
          </Button>
        </Reveal>
      ) : null}

      <Reveal className="mt-10">
        <EventEnquiryForm key={prefill?.nonce ?? 0} prefill={prefill} />
      </Reveal>
    </Section>
  );
}
