"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { DayPicker, type DateRange } from "react-day-picker";
import { format, isValid, parseISO } from "date-fns";
import { cn } from "@/lib/cn";
import { CalendarDaysIcon, ChevronDownIcon } from "./icons";

type DateRangePickerProps = {
  from?: string;
  to?: string;
  onChange: (range: { from?: string; to?: string }) => void;
  error?: string;
  disabled?: boolean;
  className?: string;
};

function toDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = parseISO(value);
  return isValid(date) ? date : undefined;
}

function toIso(date?: Date): string | undefined {
  return date ? format(date, "yyyy-MM-dd") : undefined;
}

function displayDate(value?: string): string | undefined {
  const date = toDate(value);
  return date ? format(date, "d MMM yyyy") : undefined;
}

export function DateRangePicker({
  from,
  to,
  onChange,
  error,
  disabled = false,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [today] = useState(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  });

  const selected: DateRange | undefined =
    from || to ? { from: toDate(from), to: toDate(to) } : undefined;

  const fromLabel = displayDate(from);
  const toLabel = displayDate(to);

  function handleSelect(range: DateRange | undefined) {
    onChange({ from: toIso(range?.from), to: toIso(range?.to) });
    // Keep the calendar open after the first click (check-in) and close it
    // only when both check-in and check-out are chosen.
    if (range?.from && range?.to) {
      setOpen(false);
    }
  }

  const pickingCheckOut = Boolean(from) && !to;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="type-label-md uppercase text-on-surface-variant">
        Dates
      </span>
      <Popover.Root open={open} onOpenChange={setOpen} modal>
        <Popover.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            data-invalid={error ? true : undefined}
            aria-describedby={error ? "date-range-error" : undefined}
            className={cn(
              "type-body-md flex h-11 w-full items-center gap-2 rounded-xs border bg-surface-lowest px-3.5 text-left text-on-surface transition-colors duration-150 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
              error ? "border-error" : "border-outline-variant",
            )}
          >
            <CalendarDaysIcon className="h-4 w-4 shrink-0 text-outline" />
            <span
              className={cn(
                "flex-1 truncate tabular-nums",
                !fromLabel && !toLabel && "text-outline/80",
              )}
            >
              {fromLabel || toLabel
                ? `${fromLabel ?? "Arrival"} — ${toLabel ?? "Departure"}`
                : "Select arrival & departure"}
            </span>
            <ChevronDownIcon className="h-4 w-4 shrink-0 text-outline" />
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            data-lenis-prevent
            align="start"
            sideOffset={8}
            collisionPadding={16}
            className="data-[state=open]:animate-surface-enter data-[state=closed]:hidden z-[120] rounded-xs border border-outline-variant/60 bg-surface-lowest p-3 shadow-warm focus:outline-none"
          >
            <p className="type-body-sm mb-2 text-on-surface-variant" aria-live="polite">
              {pickingCheckOut
                ? "Now pick your check-out date."
                : "Pick your check-in date, then your check-out date."}
            </p>
            <DayPicker
              mode="range"
              selected={selected}
              onSelect={handleSelect}
              disabled={{ before: today }}
              min={1}
              startMonth={today}
              defaultMonth={selected?.from ?? today}
              numberOfMonths={1}
              showOutsideDays={false}
            />
            <div className="mt-2 flex items-center justify-between border-t border-outline-variant/50 pt-3">
              <button
                type="button"
                onClick={() => onChange({ from: undefined, to: undefined })}
                className="type-label-md uppercase text-on-surface-variant transition-colors hover:text-primary"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="type-label-md uppercase text-primary transition-colors hover:text-primary-container"
              >
                Done
              </button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {error ? (
        <p id="date-range-error" className="type-body-sm text-error">
          {error}
        </p>
      ) : (
        <p className="type-body-sm text-on-surface-variant">
          Check-in from 1:00 PM · Check-out by 11:00 AM.
        </p>
      )}
    </div>
  );
}
