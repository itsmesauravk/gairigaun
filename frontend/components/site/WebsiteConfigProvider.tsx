"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { defaultWebsiteConfig } from "@/config/website";
import { resolveAssetUrl } from "@/lib/api/client";
import { loadWebsiteConfig } from "@/lib/site-config/get-website-config";
import type { WebsiteConfig } from "@/lib/site-config/types";

type WebsiteConfigContextValue = {
  config: WebsiteConfig;
  ready: boolean;
  refresh: () => Promise<void>;
};

const WebsiteConfigContext = createContext<WebsiteConfigContextValue | null>(
  null,
);

export function WebsiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<WebsiteConfig>(defaultWebsiteConfig);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const next = await loadWebsiteConfig();
    setConfig(next);
    setReady(true);
  }, []);

  useEffect(() => {
    let active = true;
    void loadWebsiteConfig()
      .then((next) => {
        if (!active) return;
        setConfig(next);
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = config.metadata.locale;
    root.style.setProperty("--primary", config.theme.primary);
    root.style.setProperty("--secondary", config.theme.secondary);
    root.style.setProperty("--background", config.theme.background);
    root.style.setProperty("--surface", config.theme.background);
    root.style.setProperty("--surface-bright", config.theme.background);

    const favicon = document.getElementById(
      "app-favicon",
    ) as HTMLLinkElement | null;
    if (favicon) {
      favicon.href = resolveAssetUrl(config.assets.favicon);
    }

    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (description) {
      description.content = config.metadata.description;
    }
  }, [config]);

  const value = useMemo<WebsiteConfigContextValue>(
    () => ({ config, ready, refresh }),
    [config, ready, refresh],
  );

  return (
    <WebsiteConfigContext.Provider value={value}>
      {children}
    </WebsiteConfigContext.Provider>
  );
}

export function useWebsiteConfig(): WebsiteConfig {
  const context = useContext(WebsiteConfigContext);
  if (!context) {
    throw new Error(
      "useWebsiteConfig must be used inside WebsiteConfigProvider",
    );
  }
  return context.config;
}

/**
 * Whether the backend site profile has finished loading. Public content
 * fetches wait for this so disabled sections are never requested.
 */
export function useWebsiteConfigReady(): boolean {
  const context = useContext(WebsiteConfigContext);
  if (!context) {
    throw new Error(
      "useWebsiteConfigReady must be used inside WebsiteConfigProvider",
    );
  }
  return context.ready;
}

/** Refetches `/api/site` so admin saves propagate to the live site. */
export function useRefreshWebsiteConfig(): () => Promise<void> {
  const context = useContext(WebsiteConfigContext);
  if (!context) {
    throw new Error(
      "useRefreshWebsiteConfig must be used inside WebsiteConfigProvider",
    );
  }
  return context.refresh;
}

/** Sets the document title using the configured site name as a suffix. */
export function usePageTitle(title?: string): void {
  const website = useWebsiteConfig();
  useEffect(() => {
    document.title = title
      ? `${title} · ${website.name}`
      : website.metadata.title;
  }, [title, website.name, website.metadata.title]);
}
