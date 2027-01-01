import type { ImgHTMLAttributes } from "react";
import { resolveAssetUrl } from "@/lib/api/client";
import { cn } from "@/lib/cn";

type AppImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt" | "width" | "height"
> & {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  unoptimized?: boolean;
  quality?: number;
};

/**
 * Drop-in replacement for `next/image` in the Vite SPA. Renders a standard
 * `<img>` with sensible lazy loading and fill positioning.
 */
export default function AppImage({
  src,
  alt,
  fill = false,
  width,
  height,
  priority = false,
  unoptimized: _unoptimized,
  quality: _quality,
  className,
  loading,
  decoding = "async",
  ...props
}: AppImageProps) {
  return (
    <img
      {...props}
      src={resolveAssetUrl(src)}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={loading ?? (priority ? "eager" : "lazy")}
      fetchPriority={priority ? "high" : undefined}
      decoding={decoding}
      className={cn(
        fill ? "absolute inset-0 h-full w-full" : undefined,
        className,
      )}
    />
  );
}
