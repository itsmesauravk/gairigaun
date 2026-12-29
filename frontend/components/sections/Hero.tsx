"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { addDays, format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import {
  CalendarIcon,
  FlowerIcon,
  GuestsIcon,
} from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import { findVilla } from "@/lib/booking";
import { heroImage, villas } from "@/lib/content";
import { formatNpr } from "@/lib/format";

type AvailabilityResponse = {
  available?: boolean;
  reason?: string;
  error?: string;
  nights?: number;
  total?: number;
  deposit?: number;
};

const inputClass =
  "type-body-md h-12 w-full rounded-xs border border-outline-variant bg-surface-lowest px-3.5 text-on-surface transition-colors duration-150 focus:border-primary focus:outline-none";

export function Hero() {
  const { openBooking } = useSiteActions();
  const heroRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const backgroundScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.18]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.25]);

  const [today, setToday] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [villaId, setVillaId] = useState(villas[0].id);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setToday(format(new Date(), "yyyy-MM-dd")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  const minCheckOut = checkIn
    ? format(addDays(parseISO(checkIn), 1), "yyyy-MM-dd")
    : today || undefined;

  async function handleCheckAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkIn || !checkOut) {
      setError("Please choose your check-in and check-out dates.");
      return;
    }
    if (checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }
    const villa = findVilla(villaId);
    if (!villa) {
      setError("Please choose a villa.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          villaId,
          arrival: checkIn,
          departure: checkOut,
          guests,
        }),
      });
      const result = (await response.json()) as AvailabilityResponse;
      if (!response.ok) {
        throw new Error(result.error ?? "Could not check availability.");
      }
      if (!result.available) {
        const reason =
          result.reason ?? "Please try different dates or another villa.";
        setError(reason);
        toast.error("Not available for these details", { description: reason });
        return;
      }

      const nights = result.nights ?? 1;
      const total = result.total ?? villa.rate * nights;
      const deposit = result.deposit ?? Math.round(total * 0.3);
      toast.success("Villa available", {
        description: `${villa.name} · ${nights} ${nights === 1 ? "night" : "nights"} · ${formatNpr(total)}`,
      });
      openBooking({
        title: "Reserve your stay",
        villaId,
        arrival: checkIn,
        departure: checkOut,
        guests,
        type: "stay",
        availabilitySummary: `${villa.name} is available for ${nights} ${nights === 1 ? "night" : "nights"} from ${formatNpr(total)}, with a 30% advance of ${formatNpr(deposit)}. Send an enquiry or continue to payment.`,
      });
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Could not check availability. Please try again.";
      setError(message);
      toast.error("Availability check failed", { description: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
    <section
      ref={heroRef}
      id="hero"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-inverse-surface"
    >
      <motion.div
        aria-hidden
        className="absolute inset-[-8%]"
        style={reduceMotion ? undefined : { y: backgroundY, scale: backgroundScale }}
      >
        {/*<Image
          src={heroImage}
          alt="Mist drifting over the green hills of Chandragiri at dawn"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />*/}
        <video
          src="/videos/gg_sample.mp4"
          poster="/logo/full_logo.png"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-label="Mist drifting over the green hills of Chandragiri at dawn"
          className="h-full w-full object-cover"
        />
      </motion.div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(10,18,12,0.78)_0%,rgba(10,18,12,0.54)_34%,rgba(10,18,12,0.18)_66%,rgba(10,18,12,0)_100%)]"
      />

      <div
        aria-hidden
        className="pointer-events-none absolute right-[22%] bottom-40 hidden text-secondary-container/30 lg:block"
      >
      </div>

      <motion.div
        className="relative z-10 flex flex-1 flex-col"
        style={reduceMotion ? undefined : { y: contentY, opacity: contentOpacity }}
      >
        <Container className="flex flex-1 flex-col justify-center pt-36 pb-10 md:pt-40">
          <div className="max-w-5xl animate-reveal-up">
            <p className="type-label-md font-semibold tracking-[0.18em] text-surface-lowest/90 uppercase">
              Chandragiri, Kathmandu
            </p>
            <h1 className="mt-4 max-w-5xl font-sans text-5xl leading-[0.98] font-bold tracking-[-0.04em] text-surface-lowest sm:text-6xl md:text-7xl lg:text-8xl">
              A quieter side of Kathmandu.
            </h1>
          </div>
        </Container>
      </motion.div>
    </section>

        {/* Quick availability bar sits below the hero on mobile and overlaps it on larger screens. */}
        <Container className="relative z-20 pt-5 pb-8 md:-mt-24 md:pt-0 md:pb-12">
          <form
            onSubmit={handleCheckAvailability}
            className="animate-reveal-up grid grid-cols-1 gap-3 rounded-xl border border-outline-variant/45 bg-surface-lowest/95 p-4 shadow-warm backdrop-blur-xl [animation-delay:180ms] sm:grid-cols-2 sm:gap-4 sm:p-5 lg:grid-cols-[1.05fr_1.05fr_0.7fr_1.65fr_auto] lg:items-end lg:gap-4 lg:p-6"
            aria-label="Check villa availability"
          >
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="type-label-md uppercase text-on-surface-variant">
                Check in
              </span>
              <span className="relative min-w-0">
                <CalendarIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-outline" />
                <input
                  type="date"
                  value={checkIn}
                  min={today || undefined}
                  onChange={(event) => {
                    const next = event.target.value;
                    setCheckIn(next);
                    setError("");
                    if (checkOut && next && checkOut <= next) setCheckOut("");
                  }}
                  className={`${inputClass} !rounded-lg pl-10`}
                  aria-label="Check in"
                />
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="type-label-md uppercase text-on-surface-variant">
                Check out
              </span>
              <span className="relative min-w-0">
                <CalendarIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-outline" />
                <input
                  type="date"
                  value={checkOut}
                  min={minCheckOut}
                  onChange={(event) => {
                    setCheckOut(event.target.value);
                    setError("");
                  }}
                  className={`${inputClass} !rounded-lg pl-10`}
                  aria-label="Check out"
                />
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="type-label-md uppercase text-on-surface-variant">
                Guests
              </span>
              <span className="relative min-w-0">
                <GuestsIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-outline" />
                <select
                  value={guests}
                  onChange={(event) => {
                    setGuests(Number(event.target.value));
                    setError("");
                  }}
                  className={`${inputClass} !rounded-lg appearance-none pl-10`}
                  aria-label="Guests"
                >
                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                    (count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? "Guest" : "Guests"}
                      </option>
                    ),
                  )}
                </select>
              </span>
            </label>

            <label className="flex min-w-0 flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
              <span className="type-label-md uppercase text-on-surface-variant">
                Villa
              </span>
              <select
                value={villaId}
                onChange={(event) => {
                  setVillaId(event.target.value);
                  setError("");
                }}
                className={`${inputClass} !rounded-lg min-w-0 appearance-none text-ellipsis`}
                aria-label="Villa"
              >
                {villas.map((villa) => (
                  <option key={villa.id} value={villa.id}>
                    {villa.name} · {formatNpr(villa.rate)} / night
                  </option>
                ))}
              </select>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading}
              className="h-12 w-full !rounded-lg sm:col-span-2 lg:col-span-1"
            >
              {loading ? "Checking…" : "Check availability"}
            </Button>

            {error ? (
              <p
                role="alert"
                className="type-body-sm text-error sm:col-span-2 lg:col-span-5"
              >
                {error}
              </p>
            ) : null}
          </form>
        </Container>
    </>
  );
}
