import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type AdminSectionCardProps = {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
};

export function AdminSectionCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: AdminSectionCardProps) {
  const hasHeader = Boolean(title || description || action);

  return (
    <Card variant="outlined" padding="none" className={className}>
      {hasHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant/50 px-5 py-4 md:px-6">
          <div className="min-w-0">
            {title ? (
              <h2 className="type-title-md text-on-surface">{title}</h2>
            ) : null}
            {description ? (
              <p className="type-body-sm mt-1 text-on-surface-variant">
                {description}
              </p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {action}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className={cn("p-5 md:p-6", bodyClassName)}>{children}</div>
    </Card>
  );
}
