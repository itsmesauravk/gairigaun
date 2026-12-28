import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  tone?: "default" | "light";
  className?: string;
};

export function Eyebrow({
  children,
  tone = "default",
  className,
}: {
  children: ReactNode;
  tone?: "default" | "light";
  className?: string;
}) {
  return (
    <p
      className={cn(
        "type-label-md flex items-center gap-3 uppercase",
        tone === "light" ? "text-on-primary/80" : "text-secondary",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-px w-8",
          tone === "light" ? "bg-on-primary/50" : "bg-secondary/60",
        )}
      />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "default",
  className,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div
      className={cn(
        "max-w-2xl",
        centered && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <Eyebrow
          tone={tone}
          className={centered ? "justify-center" : undefined}
        >
          {eyebrow}
        </Eyebrow>
      ) : null}
      <h2
        className={cn(
          "type-section-title mt-4 text-balance",
          tone === "light" ? "text-on-primary" : "text-on-surface",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "type-body-lg mt-5",
            tone === "light"
              ? "text-on-primary/80"
              : "text-on-surface-variant",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
