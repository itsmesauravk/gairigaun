"use client";

import { useRef, useState, type ReactNode } from "react";
import * as Popover from "@radix-ui/react-popover";
import AppLink from "@/components/ui/AppLink";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CreditCardIcon,
  LeafIcon,
  SparklesIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { whatsappUrl } from "@/lib/site-config/url";

function ActionIcon({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors duration-150 group-hover/action:bg-primary group-hover/action:text-on-primary">
      {children}
    </span>
  );
}

export function WhatsAppConcierge() {
  const { openBooking, openPayment } = useSiteActions();
  const website = useWebsiteConfig();
  const { contact } = website;
  const [open, setOpen] = useState(false);
  const actionTriggered = useRef(false);

  function runAction(action: () => void) {
    actionTriggered.current = true;
    setOpen(false);
    action();
  }

  const directMessage = `Namaste ${website.shortName}! I'd like to plan a visit. Could you help me with availability, rates or directions?`;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Chat with ${website.name}`}
          className="group fixed right-5 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-warm transition-all duration-150 ease-out hover:scale-105 hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:right-7 md:bottom-7"
        >
          <span
            aria-hidden
            className="animate-ping-soft absolute inset-0 rounded-full bg-primary/25"
          />
          <WhatsAppIcon className="relative h-6 w-6" />
          <span
            aria-hidden
            className="absolute top-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-surface-lowest bg-secondary-container"
          />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          data-lenis-prevent
          side="top"
          align="end"
          sideOffset={14}
          collisionPadding={16}
          onCloseAutoFocus={(event) => {
            if (actionTriggered.current) {
              event.preventDefault();
              actionTriggered.current = false;
            }
          }}
          className="data-[state=open]:animate-surface-enter data-[state=closed]:hidden z-[90] w-[min(21rem,calc(100vw-2rem))] overflow-hidden rounded-xs border border-outline-variant/60 bg-surface-lowest shadow-warm focus:outline-none"
        >
          <div className="flex items-start gap-3 bg-primary px-5 py-4 text-on-primary">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-on-primary/25 bg-on-primary/10">
              <LeafIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-[21px] leading-tight font-semibold">
                {website.shortName} Hosts
              </p>
              <p className="type-label-sm mt-1 flex items-center gap-2 text-on-primary/75">
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full bg-secondary-container"
                />
                Here to help · {contact.hours}
              </p>
            </div>
          </div>

          <div className="p-4">
            <p className="type-body-sm rounded-xs rounded-tl-none bg-surface-container px-4 py-3 text-on-surface-variant">
              Namaste! Planning a stay, a garden lunch or a celebration? Tell us
              what you have in mind and we will help you find the right corner
              of the hills.
            </p>

            <div className="mt-4 space-y-1.5">
              <button
                type="button"
                onClick={() =>
                  runAction(() =>
                    openBooking({
                      title: "Plan your stay",
                      type: "stay",
                      interest: "stay",
                      intent: "booking",
                    }),
                  )
                }
                className="group/action flex w-full items-center gap-3 rounded-xs border border-outline-variant/50 px-3 py-2.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-surface-low"
              >
                <ActionIcon>
                  <CalendarDaysIcon className="h-4 w-4" />
                </ActionIcon>
                <span className="min-w-0 flex-1">
                  <span className="type-title-md block text-on-surface">
                    Plan a stay
                  </span>
                  <span className="type-body-sm block text-on-surface-variant">
                    Dates, villa or package
                  </span>
                </span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-outline transition-transform duration-150 group-hover/action:translate-x-0.5 group-hover/action:text-primary" />
              </button>

              <AppLink
                href="/packages"
                onClick={() => setOpen(false)}
                className="group/action flex w-full items-center gap-3 rounded-xs border border-outline-variant/50 px-3 py-2.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-surface-low"
              >
                <ActionIcon>
                  <SparklesIcon className="h-4 w-4" />
                </ActionIcon>
                <span className="min-w-0 flex-1">
                  <span className="type-title-md block text-on-surface">
                    Explore packages
                  </span>
                  <span className="type-body-sm block text-on-surface-variant">
                    Weekends, team days & family outings
                  </span>
                </span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-outline transition-transform duration-150 group-hover/action:translate-x-0.5 group-hover/action:text-primary" />
              </AppLink>

              <AppLink
                href="/events"
                onClick={() => setOpen(false)}
                className="group/action flex w-full items-center gap-3 rounded-xs border border-outline-variant/50 px-3 py-2.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-surface-low"
              >
                <ActionIcon>
                  <LeafIcon className="h-4 w-4" />
                </ActionIcon>
                <span className="min-w-0 flex-1">
                  <span className="type-title-md block text-on-surface">
                    Plan an event
                  </span>
                  <span className="type-body-sm block text-on-surface-variant">
                    Celebrations & private gatherings
                  </span>
                </span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-outline transition-transform duration-150 group-hover/action:translate-x-0.5 group-hover/action:text-primary" />
              </AppLink>

              <button
                type="button"
                onClick={() => runAction(() => openPayment())}
                className="group/action flex w-full items-center gap-3 rounded-xs border border-outline-variant/50 px-3 py-2.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-surface-low"
              >
                <ActionIcon>
                  <CreditCardIcon className="h-4 w-4" />
                </ActionIcon>
                <span className="min-w-0 flex-1">
                  <span className="type-title-md block text-on-surface">
                    Pay an advance
                  </span>
                  <span className="type-body-sm block text-on-surface-variant">
                    Hold your villa with 30%
                  </span>
                </span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-outline transition-transform duration-150 group-hover/action:translate-x-0.5 group-hover/action:text-primary" />
              </button>
            </div>

            <a
              href={whatsappUrl(website, directMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="type-label-md mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xs bg-primary px-4 uppercase text-on-primary shadow-soft transition-colors duration-150 hover:bg-primary-container"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Continue on WhatsApp
            </a>

            <p className="type-body-sm mt-3 text-center text-on-surface-variant">
              Or call us on{" "}
              <a
                href={contact.phoneHref}
                className="font-bold text-primary transition-colors duration-150 hover:text-primary-container"
              >
                {contact.phone}
              </a>
            </p>
          </div>

          <Popover.Arrow className="fill-surface-lowest" width={14} height={7} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
