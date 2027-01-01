export const websiteFeatureKeys = [
  "intro",
  "villas",
  "packages",
  "events",
  "gallery",
  "journal",
  "reviews",
  "visit",
  "newsletter",
] as const;

export type WebsiteFeatureKey = (typeof websiteFeatureKeys)[number];

export type WebsiteFeatures = Record<WebsiteFeatureKey, boolean>;

export type WebsiteTheme = {
  primary: string;
  secondary: string;
  background: string;
};

export type WebsiteAssets = {
  logo: string;
  logoMark: string;
  favicon: string;
};

export type WebsiteTypography = {
  serif: string;
  sans: string;
  mono: string;
};

export type WebsiteNavigationLink = {
  label: string;
  href: string;
  feature?: WebsiteFeatureKey;
};

export type WebsiteFooter = {
  description: string;
  exploreHeading: string;
  reserveHeading: string;
  contactHeading: string;
};

export type WebsiteContact = {
  email: string;
  phone: string;
  phoneHref: string;
  address: string;
  hours: string;
  whatsappNumber: string;
  whatsappUrl: string;
  instagram: string;
};

export type WebsiteLocation = {
  coordinates: {
    lat: number;
    lng: number;
  };
  directionsUrl: string;
  mapEmbedUrl: string;
};

export type WebsiteMetadata = {
  title: string;
  description: string;
  locale: string;
};

export const websiteIntroCopyKeys = [
  "eyebrow",
  "title",
  "paragraph1",
  "paragraph2",
  "fact1Label",
  "fact1Value",
  "fact2Label",
  "fact2Value",
  "fact3Label",
  "fact3Value",
  "fact4Label",
  "fact4Value",
] as const;

export type WebsiteIntroCopyKey = (typeof websiteIntroCopyKeys)[number];
export type WebsiteIntroCopy = Record<WebsiteIntroCopyKey, string>;

export const websiteEventsCopyKeys = [
  "eyebrow",
  "title",
  "description",
  "calendarLabel",
  "selectedDatePrefix",
  "chooseDatePrompt",
  "eventDayLabel",
  "clearFilterLabel",
  "upcomingHeading",
  "filterLabel",
  "filter7DaysLabel",
  "filter1MonthLabel",
  "filter3MonthsLabel",
  "noEventsInRangeHeading",
  "noEventsInRangeDescription",
  "selectedDateHeading",
  "noEventsForDateHeading",
  "noEventsForDateDescription",
  "emptyHeading",
  "emptyDescription",
  "eventSingular",
  "eventPlural",
  "whatsappLabel",
  "enquireLabel",
  "enquiryNotesTemplate",
  "eventWhatsappMessage",
  "enquiryEyebrow",
  "enquiryTitle",
  "enquiryDescription",
  "eventTypeLabel",
  "preferredDateLabel",
  "guestsLabel",
  "guestsPlaceholder",
  "organisationLabel",
  "organisationPlaceholder",
  "nameLabel",
  "namePlaceholder",
  "phoneLabel",
  "phonePlaceholder",
  "emailLabel",
  "emailPlaceholder",
  "notesLabel",
  "notesPlaceholder",
  "submitLabel",
  "submittingLabel",
  "formValidationError",
  "successTitle",
  "successDescription",
  "referenceLabel",
  "eventLabel",
  "dateLabel",
  "guestsSummaryLabel",
  "continueWhatsAppLabel",
  "planAnotherLabel",
  "toastSuccessTitle",
  "toastSuccessDescription",
  "toastSuccessReference",
  "toastErrorTitle",
  "errorFallback",
  "whatsappMessage",
] as const;

export type WebsiteEventsCopyKey = (typeof websiteEventsCopyKeys)[number];
export type WebsiteEventsCopy = Record<WebsiteEventsCopyKey, string>;

export type WebsiteSections = {
  intro: WebsiteIntroCopy;
  events: WebsiteEventsCopy;
};

export type WebsiteConfig = {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  locality: string;
  assets: WebsiteAssets;
  theme: WebsiteTheme;
  typography: WebsiteTypography;
  navigation: {
    links: WebsiteNavigationLink[];
  };
  footer: WebsiteFooter;
  contact: WebsiteContact;
  location: WebsiteLocation;
  features: WebsiteFeatures;
  sections: WebsiteSections;
  metadata: WebsiteMetadata;
};

/**
 * The subset of the backend's public `/api/site` profile that the frontend
 * validates and normalizes. Fields are optional because the backend may only
 * return a partial profile.
 */
export type SiteProfileInput = {
  displayName?: string;
  shortName?: string;
  tagline?: string;
  description?: string;
  email?: string;
  phone?: string;
  address?: string;
  locality?: string;
  hours?: string;
  whatsappNumber?: string;
  instagram?: string;
  coordinates?: {
    lat?: number;
    lng?: number;
  };
  directionsUrl?: string;
  mapEmbedUrl?: string;
  assets?: {
    logo?: string;
    logoMark?: string;
    favicon?: string;
  };
  theme?: {
    primary?: string;
    secondary?: string;
    background?: string;
  };
  features?: Partial<Record<WebsiteFeatureKey, boolean>>;
  sections?: {
    intro?: Partial<Record<WebsiteIntroCopyKey, string | null>>;
    events?: Partial<Record<WebsiteEventsCopyKey, string | null>>;
  } | null;
};
