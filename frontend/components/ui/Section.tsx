import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Container } from "./Container";

type Tone = "surface" | "tint" | "muted" | "forest" | "inverse" | "white";

const tones: Record<Tone, string> = {
  surface: "bg-surface text-on-surface",
  tint: "bg-surface-low text-on-surface",
  muted: "bg-surface-container text-on-surface",
  white: "bg-surface-lowest text-on-surface",
  forest: "bg-primary text-on-primary",
  inverse: "bg-inverse-surface text-inverse-on-surface",
};

type SectionProps = HTMLAttributes<HTMLElement> & {
  tone?: Tone;
  container?: boolean;
  containerSize?: "default" | "narrow";
  children: ReactNode;
};

export function Section({
  tone = "surface",
  container = true,
  containerSize = "default",
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn("py-16 md:py-24 lg:py-28", tones[tone], className)}
      {...props}
    >
      {container ? (
        <Container size={containerSize}>{children}</Container>
      ) : (
        children
      )}
    </section>
  );
}
