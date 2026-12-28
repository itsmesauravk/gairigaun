import { NewsletterForm } from "@/components/site/NewsletterForm";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { Eyebrow } from "@/components/ui/SectionHeading";
import {
  CalendarDaysIcon,
  CheckIcon,
  FlowerIcon,
  LeafIcon,
  MailIcon,
  SparklesIcon,
} from "@/components/ui/icons";

const letterNotes = [
  {
    icon: CalendarDaysIcon,
    label: "Seasonal notes",
    detail: "What is blooming, cooking and happening on the ridge.",
  },
  {
    icon: SparklesIcon,
    label: "Quiet offers",
    detail: "Small packages and slower midweek dates, shared first.",
  },
  {
    icon: FlowerIcon,
    label: "Festival dates",
    detail: "Garden dinners and celebrations before they fill up.",
  },
];

export function Newsletter() {
  return (
    <Section
      tone="inverse"
      id="newsletter"
      className="relative overflow-hidden"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-16 text-secondary-container/10"
      >
        <FlowerIcon
          className="animate-slow-spin h-[26rem] w-[26rem]"
          strokeWidth={0.5}
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute top-10 right-[8%] hidden text-inverse-primary/10 lg:block"
      >
        <LeafIcon className="animate-float-slow h-28 w-28 -rotate-12" />
      </div>

      <div className="relative z-10 grid items-center gap-12 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
        <Reveal>
          <Eyebrow tone="light">Newsletter</Eyebrow>
          <h2 className="type-section-title mt-4 max-w-xl text-balance text-on-primary">
            Letters from the garden
          </h2>
          <p className="type-body-lg mt-5 max-w-xl text-pretty text-on-primary/80">
            Once a month at most, we share what is growing in the garden, new
            ways to gather, and the dates our calendar is opening for stays and
            celebrations.
          </p>

          <ul className="mt-9 grid gap-5 sm:grid-cols-3">
            {letterNotes.map((note) => {
              const Icon = note.icon;
              return (
                <li key={note.label}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-on-primary/20 bg-on-primary/[0.06] text-secondary-container">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <p className="type-title-md mt-3 text-on-primary">
                    {note.label}
                  </p>
                  <p className="type-body-sm mt-1 text-on-primary/70">
                    {note.detail}
                  </p>
                </li>
              );
            })}
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="rounded-xs border border-on-primary/15 bg-on-primary/[0.06] p-6 shadow-warm backdrop-blur-sm md:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                <MailIcon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="type-headline-sm text-on-primary">
                  Join the garden list
                </h3>
                <p className="type-body-sm text-on-primary/70">
                  No noise — just honest notes from the hills.
                </p>
              </div>
            </div>

            <div className="mt-7">
              <NewsletterForm />
            </div>

            <ul className="mt-6 space-y-2 border-t border-on-primary/15 pt-5">
              {[
                "One thoughtful letter a month",
                "Early word on festival dates and packages",
                "Unsubscribe whenever you like",
              ].map((item) => (
                <li
                  key={item}
                  className="type-body-sm flex items-start gap-2.5 text-on-primary/80"
                >
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-inverse-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
