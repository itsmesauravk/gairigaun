import { z } from "zod";
import {
  websiteEventsCopyKeys,
  websiteIntroCopyKeys,
  type SiteProfileInput,
} from "./types";

const optionalText = z
  .string()
  .trim()
  .min(1)
  .nullable()
  .optional()
  .catch(undefined);

const optionalHexColor = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid hex colour")
  .nullable()
  .optional()
  .catch(undefined);

const optionalUrl = z
  .string()
  .trim()
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Invalid URL")
  .nullable()
  .optional()
  .catch(undefined);

const optionalAsset = z
  .string()
  .trim()
  .refine(
    (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
    "Invalid asset path",
  )
  .nullable()
  .optional()
  .catch(undefined);

const optionalCoordinate = z
  .number()
  .finite()
  .nullable()
  .optional()
  .catch(undefined);

const optionalFlag = z.boolean().nullable().optional().catch(undefined);

const featuresSchema = z
  .object({
    intro: optionalFlag,
    villas: optionalFlag,
    packages: optionalFlag,
    events: optionalFlag,
    gallery: optionalFlag,
    journal: optionalFlag,
    reviews: optionalFlag,
    visit: optionalFlag,
    newsletter: optionalFlag,
  })
  .passthrough()
  .nullable()
  .optional()
  .catch(undefined);

const eventsCopySchema = z
  .object(
    Object.fromEntries(
      websiteEventsCopyKeys.map((key) => [key, optionalText]),
    ) as Record<(typeof websiteEventsCopyKeys)[number], typeof optionalText>,
  )
  .passthrough()
  .nullable()
  .optional()
  .catch(undefined);

const introCopySchema = z
  .object(
    Object.fromEntries(
      websiteIntroCopyKeys.map((key) => [key, optionalText]),
    ) as Record<(typeof websiteIntroCopyKeys)[number], typeof optionalText>,
  )
  .passthrough()
  .nullable()
  .optional()
  .catch(undefined);

const sectionsSchema = z
  .object({
    intro: introCopySchema,
    events: eventsCopySchema,
  })
  .passthrough()
  .nullable()
  .optional()
  .catch(undefined);

const profileSchema = z
  .object({
    displayName: optionalText,
    shortName: optionalText,
    tagline: optionalText,
    description: optionalText,
    email: optionalText,
    phone: optionalText,
    address: optionalText,
    locality: optionalText,
    hours: optionalText,
    whatsappNumber: optionalText,
    instagram: optionalText,
    coordinates: z
      .object({
        lat: optionalCoordinate,
        lng: optionalCoordinate,
      })
      .passthrough()
      .nullable()
      .optional()
      .catch(undefined),
    directionsUrl: optionalUrl,
    mapEmbedUrl: optionalUrl,
    assets: z
      .object({
        logo: optionalAsset,
        logoMark: optionalAsset,
        favicon: optionalAsset,
      })
      .passthrough()
      .nullable()
      .optional()
      .catch(undefined),
    theme: z
      .object({
        primary: optionalHexColor,
        secondary: optionalHexColor,
        background: optionalHexColor,
      })
      .passthrough()
      .nullable()
      .optional()
      .catch(undefined),
    features: featuresSchema,
    sections: sectionsSchema,
  })
  .passthrough()
  .nullable()
  .optional()
  .catch(undefined);

const siteResponseSchema = z
  .object({
    profile: profileSchema,
  })
  .passthrough();

/**
 * Validates the backend `/api/site` response at runtime. Invalid fields are
 * discarded individually so valid values in a partial profile are still kept.
 */
export function validateSiteResponse(payload: unknown): SiteProfileInput | null {
  const result = siteResponseSchema.safeParse(payload);
  if (!result.success || !result.data.profile) return null;
  return result.data.profile as SiteProfileInput;
}
