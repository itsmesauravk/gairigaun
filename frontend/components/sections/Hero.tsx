"use client";

import { useRef } from "react";
import Image from "@/components/ui/AppImage";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { heroImage } from "@/lib/content";

export function Hero() {
  const { openBooking } = useSiteActions();
  const website = useWebsiteConfig();
  const heroRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.25]);

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-inverse-surface"
    >
      <div aria-hidden className="absolute inset-0">
        <Image
          src={heroImage}
          alt={`Mist drifting over the green hills of ${website.locality} at dawn`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(10,18,12,0.78)_0%,rgba(10,18,12,0.54)_34%,rgba(10,18,12,0.18)_66%,rgba(10,18,12,0)_100%)]"
      />

      <motion.div
        className="relative z-10 flex flex-1 flex-col"
        style={reduceMotion ? undefined : { y: contentY, opacity: contentOpacity }}
      >
        <Container className="flex flex-1 flex-col justify-center pt-36 pb-20 md:pt-40">
          <div className="max-w-5xl animate-reveal-up">
            <p className="type-label-md font-semibold tracking-[0.18em] text-surface-lowest/90 uppercase">
              {website.locality}
            </p>
            <h1 className="mt-4 max-w-5xl font-sans text-5xl leading-[0.98] font-bold tracking-[-0.04em] text-surface-lowest sm:text-6xl md:text-7xl lg:text-8xl">
              A quieter side of Kathmandu.
            </h1>
            <div className="mt-8">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() =>
                  openBooking({
                    title: "Plan your stay",
                    type: "stay",
                    intent: "booking",
                  })
                }
                iconRight={<ArrowRightIcon className="h-4 w-4" />}
              >
                Plan your stay
              </Button>
            </div>
          </div>
        </Container>
      </motion.div>
    </section>
  );
}
