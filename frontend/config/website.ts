import type { WebsiteConfig } from "@/lib/site-config/types";

/**
 * Website-level defaults for the active client.
 *
 * Keep business content (villas, packages, events, gallery, journal, reviews)
 * in the content modules — this file only holds branding, navigation, footer,
 * contact details and general site metadata. Runtime values from `/api/site`
 * override these defaults through `normalizeWebsiteConfig`.
 */
export const defaultWebsiteConfig: WebsiteConfig = {
  id: "gairigaun",
  name: "Gairigaun Eco Regency",
  shortName: "Gairigaun",
  tagline: "Reconnecting Nature",
  description:
    "A garden retreat in the quiet hills of Chandragiri, Kathmandu. Private villas, garden-to-table dining, packages and celebrations — reconnecting nature, minutes from the city.",
  locality: "Chandragiri, Kathmandu",
  assets: {
    logo: "/logo/logo.png",
    logoMark: "/logo/logo-mark.png",
    favicon: "/logo/full_logo.png",
  },
  theme: {
    primary: "#275d08",
    secondary: "#8f4d18",
    background: "#fbf9f5",
  },
  typography: {
    serif: "Cormorant Garamond",
    sans: "Montserrat",
    mono: "Red Hat Mono",
  },
  navigation: {
    links: [
      { label: "Villas", href: "/villas", feature: "villas" },
      { label: "Packages & Offers", href: "/packages", feature: "packages" },
      { label: "Events", href: "/events", feature: "events" },
      { label: "Gallery", href: "/gallery", feature: "gallery" },
      { label: "Journal", href: "/journal", feature: "journal" },
      { label: "About", href: "/about" },
      { label: "Reviews", href: "/#reviews", feature: "reviews" },
      { label: "Visit", href: "/#visit", feature: "visit" },
    ],
  },
  footer: {
    description:
      "A garden retreat in the quiet hills of Chandragiri — private villas, seasonal food and unhurried days just minutes from Kathmandu.",
    exploreHeading: "Explore",
    reserveHeading: "Reserve",
    contactHeading: "Contact",
  },
  contact: {
    email: "stay@gairigaun.com",
    phone: "+977 9851040635",
    phoneHref: "tel:+9779851040635",
    address: "Chandragiri Municipality, Ward 1, Kathmandu",
    hours: "Every day · 7:00 AM – 9:00 PM",
    whatsappNumber: "9779851040635",
    whatsappUrl: "https://wa.me/9779851040635",
    instagram: "@gairigaunecoregency",
  },
  location: {
    coordinates: { lat: 27.710247, lng: 85.228269 },
    directionsUrl: "https://share.google/hw2hgG9KFDfwn7Buu",
    mapEmbedUrl:
      "https://www.google.com/maps?q=Gairigaun+Eco+Regency+Chandragiri&output=embed",
  },
  features: {
    intro: true,
    villas: true,
    packages: true,
    events: true,
    gallery: true,
    journal: true,
    reviews: true,
    visit: true,
    newsletter: true,
  },
  sections: {
    intro: {
      eyebrow: "Welcome to the hills",
      title: "A village pace, minutes from the city",
      paragraph1:
        "Tucked into a quiet hillside village in {locality}, {shortName} is only a short drive from Kathmandu's Ring Road — yet the city feels a world away. Here, mornings begin with birdsong, mist settles over the garden, and the day unfolds at the pace of the villagers around you.",
      paragraph2:
        "Our eco retreat is built with local stone, timber and rammed earth, and run with the seasons. Fruit and vegetables come from our own garden, rainwater is harvested from the roofs, and every villa opens onto green space where children can run and elders can rest.",
      fact1Label: "From Kathmandu's Ring Road",
      fact1Value: "20 min",
      fact2Label: "Fresh air above the valley",
      fact2Value: "1,520 m",
      fact3Label: "Private garden villas",
      fact3Value: "3",
      fact4Label: "Garden-to-table produce",
      fact4Value: "100%",
    },
    events: {
      eyebrow: "Events",
      title: "Gatherings in the garden.",
      description:
        "From festival brunches to long-table dinners and private celebrations, our calendar is full of good reasons to come up the hill.",
      calendarLabel: "Event calendar",
      selectedDatePrefix: "Selected",
      chooseDatePrompt: "Choose a highlighted date to explore events.",
      eventDayLabel: "Event day",
      clearFilterLabel: "Clear date",
      upcomingHeading: "Upcoming events",
      filterLabel: "Filter by date range",
      filter7DaysLabel: "Next 7 days",
      filter1MonthLabel: "Next 1 month",
      filter3MonthsLabel: "Next 3 months",
      noEventsInRangeHeading: "No upcoming events in this range",
      noEventsInRangeDescription:
        "Try a longer date range or choose a highlighted date on the calendar.",
      selectedDateHeading: "Events on {date}",
      noEventsForDateHeading: "No events on this date",
      noEventsForDateDescription:
        "Choose a highlighted date or clear the date filter to see upcoming events.",
      emptyHeading: "Nothing on the calendar yet",
      emptyDescription:
        "We host private celebrations and gatherings all year round. Pick a highlighted month or send us an enquiry and we will plan something around your date.",
      eventSingular: "event",
      eventPlural: "events",
      whatsappLabel: "WhatsApp",
      enquireLabel: "Enquire",
      enquiryNotesTemplate:
        "I'd like to know more about {title} ({date}).",
      eventWhatsappMessage:
        "Namaste {site}! I'd like to know more about {title} on {date}.",
      enquiryEyebrow: "Event enquiry",
      enquiryTitle: "Let's plan your gathering",
      enquiryDescription:
        "Tell us a little about your event and our team will reply with ideas, menus and availability.",
      eventTypeLabel: "Event type",
      preferredDateLabel: "Preferred date",
      guestsLabel: "Estimated guests",
      guestsPlaceholder: "20",
      organisationLabel: "Organisation",
      organisationPlaceholder: "Company, school or group (optional)",
      nameLabel: "Your name",
      namePlaceholder: "Ananya Sharma",
      phoneLabel: "Phone / WhatsApp",
      phonePlaceholder: "+977 98XXXXXXXX",
      emailLabel: "Email",
      emailPlaceholder: "you@example.com",
      notesLabel: "Notes",
      notesPlaceholder:
        "Theme, menu preferences, accommodation needs, timings…",
      submitLabel: "Send event enquiry",
      submittingLabel: "Sending…",
      formValidationError: "Please check the highlighted fields.",
      successTitle: "Event enquiry received",
      successDescription:
        "Thank you, {name}. Our events team will write to you within one working day with ideas and availability for your {eventType}.",
      referenceLabel: "Reference",
      eventLabel: "Event",
      dateLabel: "Date",
      guestsSummaryLabel: "Guests",
      continueWhatsAppLabel: "Continue on WhatsApp",
      planAnotherLabel: "Plan another event",
      toastSuccessTitle: "Event enquiry sent",
      toastSuccessDescription:
        "Our events team will reply within one working day.",
      toastSuccessReference:
        "Your reference is {reference}. Our events team will reply within a day.",
      toastErrorTitle: "Event enquiry not sent",
      errorFallback: "Something went wrong. Please try again.",
      whatsappMessage:
        "Namaste {site}! I've sent an event enquiry ({reference}) for {eventType} on {date} for {guests} guests. My name is {name}.",
    },
  },
  metadata: {
    title: "Gairigaun Eco Regency — Reconnecting Nature in Chandragiri",
    description:
      "A garden retreat in the quiet hills of Chandragiri, Kathmandu. Private villas, garden-to-table dining, packages and celebrations — reconnecting nature, minutes from the city.",
    locale: "en",
  },
};
