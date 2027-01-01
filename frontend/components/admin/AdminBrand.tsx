"use client";

import Image from "@/components/ui/AppImage";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { cn } from "@/lib/cn";

type AdminBrandProps = {
  variant?: "full" | "mark";
  className?: string;
  priority?: boolean;
};

/**
 * Client-branded logo for the admin area. Reads the normalized website
 * configuration from `/api/site` so admin and public branding stay in sync.
 */
export function AdminBrand({
  variant = "full",
  className,
  priority = false,
}: AdminBrandProps) {
  const website = useWebsiteConfig();

  if (variant === "mark") {
    return (
      <Image
        src={website.assets.logoMark}
        alt={website.name}
        width={818}
        height={694}
        priority={priority}
        className={cn("h-10 w-auto object-contain", className)}
      />
    );
  }

  return (
    <Image
      src={website.assets.logo}
      alt={website.name}
      width={1396}
      height={1127}
      priority={priority}
      className={cn("h-20 w-auto object-contain", className)}
    />
  );
}
