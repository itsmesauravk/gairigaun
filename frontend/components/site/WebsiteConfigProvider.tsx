"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { WebsiteConfig } from "@/lib/site-config/types";

const WebsiteConfigContext = createContext<WebsiteConfig | null>(null);

export function WebsiteConfigProvider({
  config,
  children,
}: {
  config: WebsiteConfig;
  children: ReactNode;
}) {
  return (
    <WebsiteConfigContext.Provider value={config}>
      {children}
    </WebsiteConfigContext.Provider>
  );
}

export function useWebsiteConfig(): WebsiteConfig {
  const config = useContext(WebsiteConfigContext);
  if (!config) {
    throw new Error(
      "useWebsiteConfig must be used inside WebsiteConfigProvider",
    );
  }
  return config;
}
