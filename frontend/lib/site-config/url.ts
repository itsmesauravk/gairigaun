import type { WebsiteConfig } from "./types";

/** Builds a WhatsApp deep link using the normalized website contact config. */
export function whatsappUrl(
  website: Pick<WebsiteConfig, "contact">,
  message: string,
): string {
  const base = website.contact.whatsappUrl;
  return `${base}${base.includes("?") ? "&" : "?"}text=${encodeURIComponent(message)}`;
}
