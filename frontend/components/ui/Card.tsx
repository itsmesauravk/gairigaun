import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardVariant = "elevated" | "outlined" | "interactive" | "group";

const variants: Record<CardVariant, string> = {
  elevated: "bg-surface-lowest shadow-soft border border-outline-variant/30",
  outlined: "bg-surface-lowest border border-outline-variant/60",
  interactive:
    "group bg-surface-lowest shadow-soft border border-outline-variant/30 transition-all duration-300 ease-surface hover:-translate-y-1 hover:shadow-warm",
  group: "group bg-transparent",
};

const paddings = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
} as const;

type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
  padding?: keyof typeof paddings;
  children: ReactNode;
};

export function Card({
  variant = "elevated",
  padding = "none",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xs",
        variants[variant],
        paddings[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
