import { defaultWebsiteConfig } from "./website";
import type { WebsiteFeatures } from "@/lib/site-config/types";

/** Per-client static workspace copy. Runtime website values come from `/api/site`. */
export type ClientFeatures = WebsiteFeatures;

export const activeClient = {
  id: defaultWebsiteConfig.id,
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
  },
} as const;

export type ActiveClient = typeof activeClient;
