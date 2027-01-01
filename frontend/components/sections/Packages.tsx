"use client";

import Image from "@/components/ui/AppImage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ArrowRightIcon,
  CheckIcon,
  FlowerIcon,
  LeafIcon,
} from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import { formatNpr } from "@/lib/format";

export function Packages({
  showViewMore = true,
}: {
  showViewMore?: boolean;
}) {
  const { packages, openBooking } = useSiteActions();
  const visiblePackages = packages.filter((pkg) => pkg.active);

  return (
    <Section
      tone="inverse"
      id="packages"
      className="relative overflow-hidden"
      container={false}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 text-inverse-primary/10"
      >
        <FlowerIcon className="animate-slow-spin h-[30rem] w-[30rem]" strokeWidth={0.5} />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-16 text-secondary-container/10"
      >
        <LeafIcon className="h-72 w-72 -rotate-12" strokeWidth={0.5} />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(153,215,118,0.12),transparent_45%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <Reveal className="max-w-2xl">
            <SectionHeading
              eyebrow="Packages & Offers"
              tone="light"
              title="More ways to gather, celebrate and unwind."
              description="Thoughtful escapes for couples, teams and families — each one includes the garden, the kitchen and a little room to breathe."
            />
          </Reveal>
        </div>

        {visiblePackages.length > 0 ? (
          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {visiblePackages.map((pkg, index) => (
              <Reveal key={pkg.id} delay={index * 0.07} className="h-full">
                <article
                  id={`package-${pkg.id}`}
                  className="group flex h-full scroll-mt-28 flex-col overflow-hidden rounded-xs border border-on-primary/15 bg-on-primary/[0.06] transition-colors duration-300 hover:border-on-primary/35"
                >
                  <div className="relative h-44 overflow-hidden">
                    <Image
                      src={pkg.image}
                      alt={pkg.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-t from-inverse-surface via-inverse-surface/20 to-transparent"
                    />
                    {pkg.badge ? (
                      <Badge
                        tone="light"
                        className="absolute top-4 left-4 bg-inverse-surface/80 text-on-primary backdrop-blur-sm"
                      >
                        {pkg.badge}
                      </Badge>
                    ) : null}
                    <h3 className="type-headline-sm absolute bottom-4 left-5 text-on-primary">
                      {pkg.name}
                    </h3>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <p className="type-body-md text-on-primary/80">
                      {pkg.description}
                    </p>

                    <ul className="mt-5 space-y-2.5">
                      {pkg.inclusions.map((item) => (
                        <li
                          key={item}
                          className="type-body-sm flex items-start gap-2.5 text-on-primary/85"
                        >
                          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-inverse-primary" />
                          {item}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto flex items-end justify-between gap-4 border-t border-on-primary/15 pt-6">
                      <div>
                        <p className="font-sans text-[32px] leading-none font-medium text-on-primary tabular-nums">
                          {formatNpr(pkg.price)}
                        </p>
                        <p className="type-label-sm mt-1.5 uppercase text-on-primary/65">
                          {pkg.unit}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="inverse"
                      size="md"
                      className="mt-5 w-full"
                      iconRight={<ArrowRightIcon className="h-4 w-4" />}
                      onClick={() =>
                        openBooking({
                          title: `Book ${pkg.name}`,
                          packageName: pkg.name,
                          type: "package",
                          guests: 2,
                          interest: `${pkg.name} package`,
                        })
                      }
                    >
                      Book this package
                    </Button>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-xs border border-on-primary/20 bg-on-primary/[0.06] p-10 text-center">
            <p className="type-headline-sm text-on-primary">
              Packages are being refreshed.
            </p>
            <p className="type-body-md mx-auto mt-2 max-w-md text-on-primary/75">
              Our team is updating this season&apos;s offers. Send us an enquiry
              and we will tailor something just for you.
            </p>
            <Button
              variant="inverse"
              size="md"
              className="mt-6"
              onClick={() => openBooking({ title: "Plan your stay" })}
            >
              Enquire now
            </Button>
          </div>
        )}

        <p className="type-body-sm mt-8 text-on-primary/60">
          Sample rates for planning · packages can be tailored for groups,
          seasons and private buyouts.
        </p>

        {showViewMore ? (
          <div className="mt-8 flex justify-center">
            <Button
              href="/packages"
              variant="inverse"
              size="md"
              iconRight={<ArrowRightIcon className="h-4 w-4" />}
            >
              View more
            </Button>
          </div>
        ) : null}
      </div>
    </Section>
  );
}
