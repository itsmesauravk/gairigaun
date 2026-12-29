import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type AdminPageHeaderProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-end justify-between gap-5 border-b border-outline-variant/50 pb-7",
        className,
      )}
    >
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? (
          <p className="type-label-md uppercase text-secondary">{eyebrow}</p>
        ) : null}
        <h1 className="type-headline-lg mt-2 text-balance text-on-surface">
          {title}
        </h1>
        {description ? (
          <p className="type-body-sm mt-2 text-on-surface-variant">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </header>
  );
}
