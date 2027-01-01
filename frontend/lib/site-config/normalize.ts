import { defaultWebsiteConfig } from "@/config/website";
import {
  websiteEventsCopyKeys,
  websiteFeatureKeys,
  websiteIntroCopyKeys,
  type SiteProfileInput,
  type WebsiteConfig,
  type WebsiteEventsCopy,
  type WebsiteFeatures,
  type WebsiteIntroCopy,
} from "./types";

const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function hexColor(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value.trim())
    ? value.trim()
    : fallback;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function assetPath(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed.startsWith("/") || /^https?:\/\//i.test(trimmed)
    ? trimmed
    : fallback;
}

function httpUrl(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:"
      ? trimmed
      : fallback;
  } catch {
    return fallback;
  }
}

function phoneHref(phone: string, fallback: string): string {
  const dialable = phone.replace(/[^\d+]/g, "");
  return dialable ? `tel:${dialable}` : fallback;
}

function whatsappNumber(value: unknown, fallback: string): string {
  const digits = text(value, "").replace(/\D/g, "");
  return digits || fallback.replace(/\D/g, "");
}

function normalizeFeatures(
  input: SiteProfileInput["features"] | undefined,
  defaults: WebsiteFeatures,
): WebsiteFeatures {
  const source =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    websiteFeatureKeys.map((key) => [
      key,
      typeof source[key] === "boolean" ? source[key] : defaults[key],
    ]),
  ) as WebsiteFeatures;
}

function normalizeIntroCopy(
  input: SiteProfileInput["sections"] | undefined,
  defaults: WebsiteIntroCopy,
): WebsiteIntroCopy {
  const section =
    input && typeof input === "object" && !Array.isArray(input)
      ? input.intro
      : undefined;
  const source =
    section && typeof section === "object" && !Array.isArray(section)
      ? (section as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    websiteIntroCopyKeys.map((key) => [
      key,
      text(source[key], defaults[key]),
    ]),
  ) as WebsiteIntroCopy;
}

function normalizeEventsCopy(
  input: SiteProfileInput["sections"] | undefined,
  defaults: WebsiteEventsCopy,
): WebsiteEventsCopy {
  const section =
    input && typeof input === "object" && !Array.isArray(input)
      ? input.events
      : undefined;
  const source =
    section && typeof section === "object" && !Array.isArray(section)
      ? (section as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    websiteEventsCopyKeys.map((key) => [
      key,
      text(source[key], defaults[key]),
    ]),
  ) as WebsiteEventsCopy;
}

function metadataTitle(
  profile: SiteProfileInput | null | undefined,
  name: string,
  tagline: string,
  locality: string,
  fallback: string,
): string {
  if (!profile) return fallback;
  const hasTitleParts =
    typeof profile.displayName === "string" ||
    typeof profile.tagline === "string" ||
    typeof profile.locality === "string";
  if (!hasTitleParts) return fallback;
  const place = locality.split(",")[0]?.trim();
  return place ? `${name} — ${tagline} in ${place}` : `${name} — ${tagline}`;
}

/**
 * Deeply merges the validated backend profile over the website defaults.
 * Nested objects are merged field-by-field so a partial or null value never
 * removes the rest of the default configuration.
 */
export function normalizeWebsiteConfig(
  profile: SiteProfileInput | null | undefined,
  defaults: WebsiteConfig = defaultWebsiteConfig,
): WebsiteConfig {
  const safeProfile = profile ?? {};
  const name = text(safeProfile.displayName, defaults.name);
  const shortName = text(safeProfile.shortName, defaults.shortName);
  const tagline = text(safeProfile.tagline, defaults.tagline);
  const description = text(safeProfile.description, defaults.description);
  const locality = text(safeProfile.locality, defaults.locality);

  const phone = text(safeProfile.phone, defaults.contact.phone);
  const number = whatsappNumber(
    safeProfile.whatsappNumber,
    defaults.contact.whatsappNumber,
  );
  const coordinates = safeProfile.coordinates;
  const assets = safeProfile.assets;
  const theme = safeProfile.theme;

  return {
    id: defaults.id,
    name,
    shortName,
    tagline,
    description,
    locality,
    assets: {
      logo: assetPath(assets?.logo, defaults.assets.logo),
      logoMark: assetPath(assets?.logoMark, defaults.assets.logoMark),
      favicon: assetPath(assets?.favicon, defaults.assets.favicon),
    },
    theme: {
      primary: hexColor(theme?.primary, defaults.theme.primary),
      secondary: hexColor(theme?.secondary, defaults.theme.secondary),
      background: hexColor(theme?.background, defaults.theme.background),
    },
    typography: { ...defaults.typography },
    navigation: {
      links: defaults.navigation.links.map((link) => ({ ...link })),
    },
    footer: { ...defaults.footer },
    contact: {
      email: text(safeProfile.email, defaults.contact.email),
      phone,
      phoneHref: phoneHref(phone, defaults.contact.phoneHref),
      address: text(safeProfile.address, defaults.contact.address),
      hours: text(safeProfile.hours, defaults.contact.hours),
      whatsappNumber: number,
      whatsappUrl: `https://wa.me/${number}`,
      instagram: text(safeProfile.instagram, defaults.contact.instagram),
    },
    location: {
      coordinates: {
        lat: finiteNumber(
          coordinates?.lat,
          defaults.location.coordinates.lat,
        ),
        lng: finiteNumber(
          coordinates?.lng,
          defaults.location.coordinates.lng,
        ),
      },
      directionsUrl: httpUrl(
        safeProfile.directionsUrl,
        defaults.location.directionsUrl,
      ),
      mapEmbedUrl: httpUrl(
        safeProfile.mapEmbedUrl,
        defaults.location.mapEmbedUrl,
      ),
    },
    features: normalizeFeatures(safeProfile.features, defaults.features),
    sections: {
      intro: normalizeIntroCopy(safeProfile.sections, defaults.sections.intro),
      events: normalizeEventsCopy(safeProfile.sections, defaults.sections.events),
    },
    metadata: {
      title: metadataTitle(
        profile,
        name,
        tagline,
        locality,
        defaults.metadata.title,
      ),
      description: text(
        safeProfile.description,
        defaults.metadata.description,
      ),
      locale: defaults.metadata.locale,
    },
  };
}
