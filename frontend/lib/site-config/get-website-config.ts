import { cache } from "react";
import { unstable_cache } from "next/cache";
import { defaultWebsiteConfig } from "@/config/website";
import { normalizeWebsiteConfig } from "./normalize";
import { validateSiteResponse } from "./validation";

export const WEBSITE_CONFIG_TAG = "website-config";
export const WEBSITE_CONFIG_REVALIDATE_SECONDS = 300;

const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

async function loadWebsiteConfig() {
  try {
    const response = await fetch(`${BACKEND_API_URL}/api/site`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error(
        `Website config request failed with ${response.status}; using defaults.`,
      );
      return normalizeWebsiteConfig(null, defaultWebsiteConfig);
    }

    const payload: unknown = await response.json().catch(() => null);
    return normalizeWebsiteConfig(
      validateSiteResponse(payload),
      defaultWebsiteConfig,
    );
  } catch (error) {
    console.error("Website config is unavailable; using defaults.", error);
    return normalizeWebsiteConfig(null, defaultWebsiteConfig);
  }
}

const getCachedWebsiteConfig = unstable_cache(loadWebsiteConfig, ["website-config"], {
  revalidate: WEBSITE_CONFIG_REVALIDATE_SECONDS,
  tags: [WEBSITE_CONFIG_TAG],
});

/** Returns the normalized website config, deduped per server request. */
export const getWebsiteConfig = cache(getCachedWebsiteConfig);
