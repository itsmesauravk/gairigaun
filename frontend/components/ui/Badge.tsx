import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "neutral" | "primary" | "secondary" | "danger" | "light";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-container text-on-surface-variant",
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/10 text-secondary",
  danger: "bg-error/10 text-error",
  light: "bg-surface-lowest/90 text-on-surface backdrop-blur-sm",
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  pill?: boolean;
};

export function Badge({
  tone = "neutral",
  pill = false,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "type-label-sm inline-flex items-center gap-1.5 px-2.5 py-1 uppercase",
        pill ? "rounded-full" : "rounded-xs",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
