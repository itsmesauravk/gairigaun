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
  shortName: site.shortName,
  description:
    "A garden retreat in the quiet hills of Chandragiri, Kathmandu. Private villas, garden-to-table dining, packages and celebrations — reconnecting nature, minutes from the city.",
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
  admin: {
    workspaceLabel: "Admin workspace",
    login: {
      eyebrow: "Gairigaun operations",
      title: "A calmer way to manage the hillside.",
      description:
        "Sign in to review site content, keep packages up to date and manage the admin workspace.",
      highlights: [
        "Role-based access for admins and super admins",
        "Content tools for the Gairigaun client site",
      ],
      footer: "Chandragiri · Kathmandu",
    },
    contact: {
      phone: site.phone,
      email: site.email,
      address: site.address,
      locality: site.locality,
    },
  },
} as const;

export type ActiveClient = typeof activeClient;
