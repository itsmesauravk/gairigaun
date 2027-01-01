import { defaultWebsiteConfig } from "@/config/website";
import { apiFetch } from "@/lib/api/client";
import { normalizeWebsiteConfig } from "./normalize";
import { validateSiteResponse } from "./validation";
import type { WebsiteConfig } from "./types";

/** Loads and normalizes the public `/api/site` profile, falling back to defaults. */
export async function loadWebsiteConfig(): Promise<WebsiteConfig> {
  try {
    const response = await apiFetch("/api/site", {
      cache: "no-store",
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
