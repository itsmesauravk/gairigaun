"use client";

import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { LegalLinks } from "@/components/site/LegalLinks";
import { useSiteActions } from "@/components/site/SiteActions";
import {
  ArrowUpRightIcon,
  ClockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { navLinks, site, whatsappUrl } from "@/lib/content";

export function Footer() {
  const { openBooking, openPayment, openReview } = useSiteActions();

  const linkClass =
    "type-body-sm text-left text-on-primary/85 transition-colors duration-150 hover:text-on-primary";

  return (
    <footer id="contact" className="bg-primary text-on-primary">
      <Container className="pt-16 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pt-20 md:pb-8">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.7fr_0.85fr_1.25fr]">
          <div>
            <Logo tone="light" />
            <p className="type-label-md mt-5 uppercase tracking-[0.22em] text-secondary-container">
              {site.tagline}
            </p>
            <p className="type-body-sm mt-3 max-w-xs text-on-primary/75">
              A garden retreat in the quiet hills of Chandragiri — private
              villas, seasonal food and unhurried days just minutes from
              Kathmandu.
            </p>
            <a
              href={site.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="type-label-md mt-6 inline-flex items-center gap-2 uppercase text-on-primary transition-colors duration-150 hover:text-secondary-container"
            >
              <MapPinIcon className="h-4 w-4" />
              Get directions
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </a>
          </div>

          <div>
            <h3 className="type-label-md uppercase text-on-primary/60">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={linkClass}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="type-label-md uppercase text-on-primary/60">
              Reserve
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openBooking({
                      title: "Reserve a villa",
                      type: "stay",
                      interest: "stay",
                    })
                  }
                  className={linkClass}
                >
                  Book a villa
                </button>
              </li>
              <li>
                <a href="#packages" className={linkClass}>
                  Explore packages
                </a>
              </li>
              <li>
                <a href="#events" className={linkClass}>
                  Plan an event
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPayment()}
                  className={linkClass}
                >
                  Pay advance
                </button>
              </li>
              <li>
                <button type="button" onClick={openReview} className={linkClass}>
                  Write a review
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="type-label-md uppercase text-on-primary/60">
              Contact
            </h3>
            <ul className="mt-4 space-y-3.5">
              <li className="type-body-sm flex gap-3 text-on-primary/85">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-container" />
                <span>{site.address}</span>
              </li>
              <li className="type-body-sm flex gap-3 text-on-primary/85">
                <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-container" />
                <a
                  href={site.phoneHref}
                  className="transition-colors duration-150 hover:text-on-primary"
                >
                  {site.phone}
                </a>
              </li>
              <li className="type-body-sm flex gap-3 text-on-primary/85">
                <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-container" />
                <a
                  href={`mailto:${site.email}`}
                  className="break-all transition-colors duration-150 hover:text-on-primary"
                >
                  {site.email}
                </a>
              </li>
              <li className="type-body-sm flex gap-3 text-on-primary/85">
                <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-container" />
                <span>{site.hours}</span>
              </li>
              <li>
                <a
                  href={whatsappUrl(
                    "Namaste Gairigaun! I'd like to ask about a stay.",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="type-label-md inline-flex items-center gap-2 uppercase text-secondary-container transition-colors duration-150 hover:text-on-primary"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp the hosts
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-on-primary/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="type-label-sm text-on-primary/60">
            © 2026 {site.name} · {site.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a
              href={`https://www.instagram.com/${site.instagram.replace("@", "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="type-label-sm text-on-primary/70 transition-colors duration-150 hover:text-on-primary"
            >
              {site.instagram}
            </a>
            <LegalLinks />
          </div>
        </div>
      </Container>
    </footer>
  );
}
