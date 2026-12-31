import { Button } from "@/components/ui/Button";
import { ImageFrame } from "@/components/ui/ImageFrame";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/SectionHeading";
import {
  ArrowRightIcon,
  FlowerIcon,
  LeafIcon,
  MapPinIcon,
} from "@/components/ui/icons";
import { introFacts, introImage } from "@/lib/content";
import type { WebsiteConfig } from "@/lib/site-config/types";

export function Intro({
  website,
  showViewMore = true,
}: {
  website: WebsiteConfig;
  showViewMore?: boolean;
}) {
  return (
    <Section tone="surface" id="story">
      <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Welcome to the hills</Eyebrow>
          <h2 className="type-section-title mt-4 max-w-xl text-balance">
            A village pace, minutes from the city
          </h2>
          <div className="type-body-lg mt-6 space-y-4 text-pretty text-on-surface-variant">
            <p>
              Tucked into a quiet hillside village in{" "}
              {website.locality.split(",")[0] || website.locality},{" "}
              {website.shortName} is only a short drive from Kathmandu&apos;s
              Ring Road — yet the city feels a world away. Here, mornings begin
              with birdsong, mist settles over the garden, and the day unfolds
              at the pace of the villagers around you.
            </p>
            <p>
              Our eco retreat is built with local stone, timber and rammed
              earth, and run with the seasons. Fruit and vegetables come from
              our own garden, rainwater is harvested from the roofs, and every
              villa opens onto green space where children can run and elders can
              rest.
            </p>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-7 border-t border-outline-variant/60 pt-8 sm:grid-cols-4">
            {introFacts.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse">
                <dt className="type-body-sm mt-2 max-w-[9rem] text-on-surface-variant">
                  {fact.label}
                </dt>
                <dd className="font-serif text-[32px] leading-none font-medium text-primary tabular-nums">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Button
              href="/villas"
              variant="primary"
              size="md"
              iconRight={<ArrowRightIcon className="h-4 w-4" />}
            >
              Discover our villas
            </Button>
            {showViewMore ? (
              <Button
                href="/about"
                variant="outline"
                size="md"
                iconRight={<ArrowRightIcon className="h-4 w-4" />}
              >
                View more
              </Button>
            ) : null}
            <a
              href={website.location.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="type-label-md inline-flex items-center gap-2 uppercase text-primary transition-colors duration-150 hover:text-primary-container"
            >
              <MapPinIcon className="h-4 w-4" />
              Find us on the map
            </a>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div
            aria-hidden
            className="absolute inset-x-8 top-6 bottom-0 translate-x-4 translate-y-4 rounded-t-full rounded-b-xs border border-primary/25"
          />
          <div
            aria-hidden
            className="absolute top-10 -left-2 hidden text-secondary/50 sm:block"
          >
            <FlowerIcon className="animate-float-slow h-11 w-11" />
          </div>
          <div className="relative mx-auto w-[86%]">
            <ImageFrame
              src={introImage}
              alt="A Nepali village nestled among terraced green hills below snowy peaks"
              ratio="auto"
              sizes="(max-width: 1024px) 80vw, 40vw"
              className="aspect-[4/5] rounded-t-full rounded-b-xs"
            />
            <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-xs border border-outline-variant/60 bg-surface-lowest p-3.5 pr-5 shadow-warm sm:-left-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <LeafIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="type-label-md uppercase text-secondary">
                  {website.locality}
                </p>
                <p className="type-body-sm mt-0.5 text-on-surface-variant">
                  1,520 m above the valley
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
