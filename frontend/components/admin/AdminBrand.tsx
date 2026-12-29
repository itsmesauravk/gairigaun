import Image from "next/image";
import { activeClient } from "@/config/client";
import { cn } from "@/lib/cn";

type AdminBrandProps = {
  variant?: "full" | "mark";
  className?: string;
  priority?: boolean;
};

/**
 * Client-branded logo for the admin area. Reads the active client's assets so
 * switching clients only requires updating `config/client.ts`.
 */
export function AdminBrand({
  variant = "full",
  className,
  priority = false,
}: AdminBrandProps) {
  if (variant === "mark") {
    return (
      <Image
        src={activeClient.assets.logoMark}
        alt={activeClient.displayName}
        width={818}
        height={694}
        priority={priority}
        className={cn("h-10 w-auto object-contain", className)}
      />
    );
  }

  return (
    <Image
      src={activeClient.assets.logo}
      alt={activeClient.displayName}
      width={1396}
      height={1127}
      priority={priority}
      className={cn("h-20 w-auto object-contain", className)}
    />
  );
}
