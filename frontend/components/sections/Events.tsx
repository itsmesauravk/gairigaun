"use client";

import { useMemo, useState } from "react";
import {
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
import { cn } from "@/lib/cn";
import { events, whatsappUrl, type EventItem } from "@/lib/content";
import { formatIsoDate } from "@/lib/format";

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const initialMonth = startOfMonth(parseISO(events[0].date));
const initialDate = events[0].date;

export function Events() {
  const [month, setMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [prefill, setPrefill] = useState<EventEnquiryPrefill | null>(null);

  const eventDateCounts = useMemo(() => {
    const counts = new Map<string, number>();
    events.forEach((event) => {
      counts.set(event.date, (counts.get(event.date) ?? 0) + 1);
    });
    return counts;
  }, []);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 0 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 0 }),
      }),
    [month],
  );

  const monthKey = format(month, "yyyy-MM");
  const monthEvents = events.filter((event) => event.date.startsWith(monthKey));

  function changeMonth(delta: number) {
    const next = addMonths(month, delta);
    setMonth(next);
    const nextKey = format(next, "yyyy-MM");
    const firstEvent = events.find((event) => event.date.startsWith(nextKey));
    setSelectedDate(firstEvent?.date ?? "");
  }

  function enquireFor(event: EventItem) {
    setPrefill((previous) => ({
      eventType: event.enquiryType,
      date: event.date,
      notes: `I'd like to know more about ${event.title} (${formatIsoDate(event.date)}).`,
      nonce: (previous?.nonce ?? 0) + 1,
    }));
  }

  return (
    <Section tone="surface" id="events">
      <Reveal>
        <SectionHeading
          eyebrow="Events"
          title="Gatherings in the garden."
          description="From festival brunches to long-table dinners and private celebrations, our calendar is full of good reasons to come up the hill."
        />
      </Reveal>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[0.92fr_1.08fr]">
        {/* Calendar */}
        <Reveal>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="type-label-md uppercase text-secondary">
                  Event calendar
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
                    onClick={() => setSelectedDate(iso)}
                    aria-label={`${format(day, "d MMMM yyyy")}${
                      eventCount > 0
                        ? `, ${eventCount} ${eventCount === 1 ? "event" : "events"}`
                        : ""
                    }`}
                    aria-pressed={selected}
                    className={cn(
                      "type-body-sm relative flex aspect-square items-center justify-center rounded-full tabular-nums transition-all duration-150",
                      selected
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

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-outline-variant/50 pt-4">
              <p className="type-body-sm text-on-surface-variant">
                {selectedDate
                  ? `Selected · ${formatIsoDate(selectedDate, "d MMMM yyyy")}`
                  : "Choose a highlighted date to explore events."}
              </p>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span className="type-label-sm uppercase text-on-surface-variant">
                  Event day
                </span>
              </span>
            </div>
          </div>
        </Reveal>

        {/* Event list */}
        <Reveal delay={0.08}>
          <div className="flex items-center justify-between gap-4">
            <h3 className="type-title-lg text-on-surface">
              {monthEvents.length > 0
                ? `What's on in ${format(month, "MMMM")}`
                : `Nothing on the calendar in ${format(month, "MMMM")}`}
            </h3>
            <span className="type-label-sm uppercase text-on-surface-variant">
              {monthEvents.length}{" "}
              {monthEvents.length === 1 ? "event" : "events"}
            </span>
          </div>

          {monthEvents.length > 0 ? (
            <div className="mt-4 space-y-4">
              {monthEvents.map((event) => {
                const date = parseISO(event.date);
                const selected = selectedDate === event.date;
                return (
                  <article
                    key={event.id}
                    className={cn(
                      "rounded-xs border bg-surface-lowest p-5 transition-all duration-200 sm:p-6",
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
                                `Namaste Gairigaun! I'd like to know more about ${event.title} on ${formatIsoDate(event.date)}.`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="type-label-md inline-flex items-center gap-1.5 uppercase text-on-surface-variant transition-colors duration-150 hover:text-primary"
                            >
                              <WhatsAppIcon className="h-4 w-4" />
                              WhatsApp
                            </a>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => enquireFor(event)}
                            >
                              Enquire
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 rounded-xs border border-dashed border-outline-variant bg-surface-low p-8 text-center">
              <MapPinIcon className="mx-auto h-7 w-7 text-primary/70" />
              <p className="type-body-md mt-3 text-on-surface-variant">
                We host private celebrations and gatherings all year round.
                Pick a highlighted month or send us an enquiry and we will plan
                something around your date.
              </p>
            </div>
          )}
        </Reveal>
      </div>

      <Reveal className="mt-10">
        <EventEnquiryForm key={prefill?.nonce ?? 0} prefill={prefill} />
      </Reveal>
    </Section>
  );
}
