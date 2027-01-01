"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useCallback, useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  QuoteIcon,
  StarIcon,
} from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import {
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";
import { cn } from "@/lib/cn";
import type { Review } from "@/lib/content";

function Stars({ rating, light = false }: { rating: number; light?: boolean }) {
  return (
    <div
      className="flex gap-0.5"
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <StarIcon
          key={index}
          className={cn(
            "h-3.5 w-3.5",
            index < rating
              ? light
                ? "fill-secondary-container text-secondary-container"
                : "fill-secondary text-secondary"
              : light
                ? "text-on-primary/25"
                : "text-outline-variant",
          )}
        />
      ))}
    </div>
  );
}

export function Reviews() {
  const { recentReview, openReview } = useSiteActions();
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  const enabled = configReady && website.features.reviews;
  const [storedReviews, setStoredReviews] = useState<Review[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    publicApiFetch("/api/reviews", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { reviews?: Review[] } | null) => {
        if (!cancelled && Array.isArray(data?.reviews)) {
          setStoredReviews(data.reviews);
        }
      })
      .catch(() => {
        // Leave reviews empty when the API is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const reviews = useMemo(() => {
    const merged = [
      ...(recentReview ? [recentReview] : []),
      ...storedReviews,
    ];
    const seen = new Set<string>();
    return merged.filter((review) => {
      if (seen.has(review.id)) return false;
      seen.add(review.id);
      return true;
    });
  }, [recentReview, storedReviews]);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: true,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const sync = () => {
      setScrollSnaps(emblaApi.scrollSnapList());
      onSelect();
    };
    const frame = requestAnimationFrame(sync);
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      cancelAnimationFrame(frame);
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    emblaApi?.reInit();
  }, [emblaApi, reviews.length]);

  const average = useMemo(() => {
    if (reviews.length === 0) return "5.0";
    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  if (!enabled) return null;

  return (
    <Section tone="forest" id="reviews" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 right-[-4rem] text-inverse-primary/10"
      >
        <QuoteIcon className="animate-float-slow h-72 w-72" strokeWidth={0.5} />
      </div>

      <div className="relative z-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal>
            <SectionHeading
              eyebrow="Guest Stories"
              tone="light"
              title="Kind words from the hillside."
              description="Real notes from couples, families and teams who swapped the city rush for garden air."
            />
          </Reveal>

          <Reveal delay={0.08}>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 rounded-xs border border-on-primary/15 bg-on-primary/[0.06] px-4 py-2.5">
                <span className="font-serif text-[28px] leading-none font-medium text-on-primary tabular-nums">
                  {average}
                </span>
                <div>
                  <Stars rating={Math.round(Number(average))} light />
                  <p className="type-label-sm mt-1 text-on-primary/65">
                    {reviews.length}{" "}
                    {reviews.length === 1 ? "story" : "stories"}
                  </p>
                </div>
              </div>
              <Button
                variant="inverse"
                size="md"
                iconLeft={<PencilIcon className="h-4 w-4" />}
                onClick={openReview}
              >
                Write a review
              </Button>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="mt-12">
          <div
            ref={emblaRef}
            className="overflow-hidden"
            role="region"
            aria-roledescription="carousel"
            aria-label="Guest reviews"
          >
            <div className="-ml-5 flex touch-pan-y">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`Review by ${review.name}`}
                  className="min-w-0 flex-[0_0_100%] pl-5 md:flex-[0_0_calc(50%+0.625rem)]"
                >
                  <figure className="flex h-full flex-col rounded-xs border border-on-primary/15 bg-on-primary/[0.06] p-7 transition-colors duration-300 hover:border-on-primary/30 md:p-8">
                    <div className="flex items-center justify-between gap-4">
                      <QuoteIcon className="h-7 w-7 text-inverse-primary/70" />
                      <Stars rating={review.rating} light />
                    </div>
                    <blockquote className="type-body-lg mt-5 flex-1 text-pretty text-on-primary/95">
                      “{review.quote}”
                    </blockquote>
                    <figcaption className="mt-7 flex items-center gap-4 border-t border-on-primary/15 pt-5">
                      <span
                        aria-hidden
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-on-primary/10 font-serif text-[20px] font-semibold text-secondary-container"
                      >
                        {review.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="type-title-md text-on-primary">
                          {review.name}
                        </p>
                        <p className="type-body-sm text-on-primary/70">
                          {[review.location, review.stay]
                            .filter(Boolean)
                            .join(" · ") || `Guest of ${website.shortName}`}
                        </p>
                      </div>
                    </figcaption>
                  </figure>
                </div>
              ))}
              {reviews.length === 0 ? (
                <div className="w-full pl-5">
                  <div className="rounded-xs border border-dashed border-on-primary/25 bg-on-primary/[0.06] p-8 text-center">
                    <p className="type-title-md text-on-primary">
                      No guest stories yet.
                    </p>
                    <p className="type-body-sm mt-1 text-on-primary/70">
                      Be the first to share your experience at{" "}
                      {website.shortName}.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Choose review slide"
            >
              {scrollSnaps.map((snap, index) => (
                <button
                  key={snap}
                  type="button"
                  role="tab"
                  aria-label={`Go to review ${index + 1}`}
                  aria-selected={selectedIndex === index}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    selectedIndex === index
                      ? "w-7 bg-secondary-container"
                      : "w-1.5 bg-on-primary/25 hover:bg-on-primary/50",
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous review"
                onClick={() => emblaApi?.scrollPrev()}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-on-primary/25 text-on-primary transition-colors duration-150 hover:border-on-primary hover:bg-on-primary/10"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next review"
                onClick={() => emblaApi?.scrollNext()}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-on-primary/25 text-on-primary transition-colors duration-150 hover:border-on-primary hover:bg-on-primary/10"
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
