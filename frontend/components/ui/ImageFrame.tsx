import Image from "@/components/ui/AppImage";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ImageFrameProps = {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  ratio?: "square" | "portrait" | "landscape" | "wide" | "tall" | "auto";
  zoomOnHover?: boolean;
  /** "parent" lets a surrounding `.group` (e.g. a Card) drive the zoom. */
  hoverGroup?: "self" | "parent";
  overlay?: ReactNode;
  children?: ReactNode;
};

const ratios = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  landscape: "aspect-[4/3]",
  wide: "aspect-[16/11]",
  tall: "aspect-[3/4]",
  auto: "",
};

export function ImageFrame({
  src,
  alt,
  className,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
  ratio = "landscape",
  zoomOnHover = true,
  hoverGroup = "self",
  overlay,
  children,
}: ImageFrameProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xs bg-surface-container",
        hoverGroup === "self" && "group",
        ratios[ratio],
        className,
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn(
          "object-cover transition-transform duration-500 ease-soft will-change-transform",
          zoomOnHover && "group-hover:scale-[1.02]",
        )}
      />
      {overlay}
      {children}
    </div>
  );
}
