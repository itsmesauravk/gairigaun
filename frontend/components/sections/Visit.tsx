import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ClockIcon,
  MailIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import type { WebsiteConfig } from "@/lib/site-config/types";
import { whatsappUrl } from "@/lib/site-config/url";

const arrivalNotes = [
  {
    label: "By taxi or private car",
    detail:
      "About 20 minutes from Kathmandu's Ring Road at Kalanki, climbing through Chandragiri's quiet lanes.",
  },
  {
    label: "From the airport",
    detail:
      "Allow 45–60 minutes from Tribhuvan International Airport depending on traffic. Pickups can be arranged with your booking.",
  },
  {
    label: "Parking & arrival",
    detail:
      "Free parking is available at the gate. Check-in begins at 1:00 PM and check-out is by 11:00 AM.",
  },
];

export function Visit({ website }: { website: WebsiteConfig }) {
  const { contact, location } = website;

  return (
    <Section tone="surface" id="visit">
      <div className="grid items-start gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        <Reveal>
          <SectionHeading
            eyebrow="Visit"
            title="Find your way up the hill."
            description={`Tucked into ${website.locality}, ${website.shortName} is close enough for a spontaneous escape and far enough to feel a world away.`}
          />

          <dl className="mt-9 grid gap-5 sm:grid-cols-2">
            <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-5">
              <dt className="type-label-md flex items-center gap-2 uppercase text-secondary">
                <MapPinIcon className="h-4 w-4" />
                Address
              </dt>
              <dd className="type-body-md mt-2 text-on-surface">
                {contact.address}
              </dd>
              <dd className="type-body-sm mt-1 text-on-surface-variant">
                {location.coordinates.lat.toFixed(6)}° N,{" "}
                {location.coordinates.lng.toFixed(6)}° E
              </dd>
            </div>

            <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-5">
              <dt className="type-label-md flex items-center gap-2 uppercase text-secondary">
                <ClockIcon className="h-4 w-4" />
                Host hours
              </dt>
              <dd className="type-body-md mt-2 text-on-surface">{contact.hours}</dd>
              <dd className="type-body-sm mt-1 text-on-surface-variant">
                Tea, check-ins and questions welcome.
              </dd>
            </div>

            <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-5">
              <dt className="type-label-md flex items-center gap-2 uppercase text-secondary">
                <PhoneIcon className="h-4 w-4" />
                Call or WhatsApp
              </dt>
              <dd className="mt-2">
                <a
                  href={contact.phoneHref}
                  className="type-title-md text-on-surface transition-colors duration-150 hover:text-primary"
                >
                  {contact.phone}
                </a>
              </dd>
              <dd className="type-body-sm mt-1 text-on-surface-variant">
                Direct line to our hosts.
              </dd>
            </div>

            <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest p-5">
              <dt className="type-label-md flex items-center gap-2 uppercase text-secondary">
                <MailIcon className="h-4 w-4" />
                Email
              </dt>
              <dd className="mt-2">
                <a
                  href={`mailto:${contact.email}`}
                  className="type-title-md break-all text-on-surface transition-colors duration-150 hover:text-primary"
                >
                  {contact.email}
                </a>
              </dd>
              <dd className="type-body-sm mt-1 text-on-surface-variant">
                We reply within one working day.
              </dd>
            </div>
          </dl>

          <ul className="mt-8 space-y-4">
            {arrivalNotes.map((note) => (
              <li
                key={note.label}
                className="flex gap-3 border-t border-outline-variant/50 pt-4"
              >
                <NavigationIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="type-title-md text-on-surface">{note.label}</p>
                  <p className="type-body-sm mt-0.5 text-on-surface-variant">
                    {note.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap gap-3">
            <Button
              href={location.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              size="md"
              iconLeft={<NavigationIcon className="h-4 w-4" />}
            >
              Get directions
            </Button>
            <Button
              href={whatsappUrl(
                website,
                `Namaste ${website.shortName}! I'd like directions and a little help planning my visit.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              size="md"
              iconLeft={<WhatsAppIcon className="h-4 w-4" />}
            >
              Ask on WhatsApp
            </Button>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="relative">
          <div
            aria-hidden
            className="absolute -top-4 -right-4 hidden h-full w-full rounded-xs border border-primary/20 lg:block"
          />
          <div className="relative overflow-hidden rounded-xs border border-outline-variant/60 bg-surface-container shadow-warm">
            <iframe
              title={`Google Map showing ${website.name} in ${website.locality}`}
              src={location.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="h-[420px] w-full border-0 md:h-[560px]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/60 bg-surface-lowest px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPinIcon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="type-title-md text-on-surface">
                    {website.name}
                  </p>
                  <p className="type-body-sm text-on-surface-variant">
                    {contact.address}
                  </p>
                </div>
              </div>
              <a
                href={location.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="type-label-md inline-flex items-center gap-1.5 uppercase text-primary transition-colors duration-150 hover:text-primary-container"
              >
                Open in Maps
                <NavigationIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
