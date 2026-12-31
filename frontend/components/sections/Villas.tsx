"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ImageFrame } from "@/components/ui/ImageFrame";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowRightIcon, GuestsIcon, LeafIcon } from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import { formatNpr } from "@/lib/format";

export function Villas({
  showViewMore = true,
}: {
  showViewMore?: boolean;
}) {
  const { openBooking, villas } = useSiteActions();

  return (
    <Section tone="tint" id="villas">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <Reveal>
          <SectionHeading
            eyebrow="Villas"
            title="Rest among the gardens."
            description="Private villas, each with its own view, veranda and quiet corner of the hills. Rates include breakfast, Wi-Fi and taxes."
          />
        </Reveal>
        <Reveal delay={0.08}>
          <div className="flex items-center gap-3 rounded-xs border border-outline-variant/60 bg-surface-lowest px-4 py-3 text-on-surface-variant">
            <LeafIcon className="h-5 w-5 shrink-0 text-primary" />
            <p className="type-body-sm max-w-[15rem]">
              Every stay includes garden breakfast and a guided village walk.
            </p>
          </div>
        </Reveal>
      </div>

      {villas.length > 0 ? (
        <div className="mt-12 flex flex-col gap-8">
          {villas.map((villa, index) => (
          <Reveal key={villa.id} delay={index * 0.07} className="h-full">
            <Card
              id={`villa-${villa.id}`}
              variant="interactive"
              className={`grid scroll-mt-28 grid-cols-1 items-center gap-0 md:grid-cols-2 ${index % 2 ? "md:[&>div:first-child]:order-2" : ""}`}
            >
              <div className="relative">
                <ImageFrame
                  src={villa.image}
                  alt={`${villa.name} — ${villa.tagline}`}
                  ratio="landscape"
                  hoverGroup="parent"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                {villa.badge ? (
                  <Badge tone="light" className="absolute top-4 left-4">
                    {villa.badge}
                  </Badge>
                ) : null}
                <span className="type-label-sm absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-inverse-surface/75 px-2.5 py-1 text-surface-lowest backdrop-blur-sm">
                  <GuestsIcon className="h-3.5 w-3.5" />
                  Sleeps {villa.sleeps}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6 md:p-9">
                <p className="type-label-sm uppercase text-secondary">
                  {villa.tagline}
                </p>
                <h3 className="type-headline-sm mt-2 text-on-surface">
                  {villa.name}
                </h3>
                <p className="type-body-md mt-3 flex-1 text-on-surface-variant">
                  {villa.description}
                </p>

                <ul className="type-body-sm mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-on-surface-variant">
                  {villa.details.map((detail) => (
                    <li key={detail} className="flex items-center gap-1.5">
                      <span
                        aria-hidden
                        className="h-1 w-1 rounded-full bg-secondary"
                      />
                      {detail}
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-outline-variant/50 pt-5">
                  <p>
                    <span className="font-sans text-[24px] leading-none font-medium text-on-surface tabular-nums">
                      {formatNpr(villa.rate)}
                    </span>
                    <span className="type-body-sm ml-1.5 text-on-surface-variant">
                      / night
                    </span>
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      openBooking({
                        title: `Reserve ${villa.name}`,
                        villaId: villa.id,
                        type: "stay",
                        guests: Math.min(2, villa.sleeps),
                        interest: `${villa.name} stay`,
                        intent: "booking",
                      })
                    }
                  >
                    Reserve
                  </Button>
                </div>
              </div>
            </Card>
          </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-xs border border-outline-variant/60 bg-surface-lowest p-10 text-center">
          <p className="type-headline-sm text-on-surface">
            Villas are being refreshed.
          </p>
          <p className="type-body-md mx-auto mt-2 max-w-md text-on-surface-variant">
            Our team is updating this season&apos;s stays. Send us an enquiry and
            we will help you plan your visit.
          </p>
          <Button
            variant="primary"
            size="md"
            className="mt-6"
            onClick={() =>
              openBooking({ title: "Enquire now", type: "stay", interest: "stay" })
            }
          >
            Enquire now
          </Button>
        </div>
      )}

      {showViewMore ? (
        <div className="mt-10 flex justify-center">
          <Button
            href="/villas"
            variant="primary"
            size="md"
            iconRight={<ArrowRightIcon className="h-4 w-4" />}
          >
            View more
          </Button>
        </div>
      ) : null}
    </Section>
  );
}
