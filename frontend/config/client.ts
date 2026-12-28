import { site } from "@/config/clients/gairigaun";

/** Per-client settings. Keep shared page and admin code independent of brand data. */
export type ClientFeatures = {
  intro: boolean;
  villas: boolean;
  packages: boolean;
  events: boolean;
  gallery: boolean;
  journal: boolean;
  reviews: boolean;
  visit: boolean;
  newsletter: boolean;
};

export const activeClient = {
  id: "gairigaun",
  displayName: site.name,
  description:
    "A garden retreat in the quiet hills of Chandragiri, Kathmandu. Private villas, garden-to-table dining, packages and celebrations — reconnecting nature, minutes from the city.",
  assets: {
    logo: "/logo/logo.png",
    favicon: "/logo/full_logo.png",
  },
  theme: {
    primary: "#275d08",
    secondary: "#8f4d18",
    background: "#fbf9f5",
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
  } satisfies ClientFeatures,
} as const;

export type ActiveClient = typeof activeClient;
