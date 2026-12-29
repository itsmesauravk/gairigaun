import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { AdminIconName } from "@/config/admin";
import { AdminIcon } from "./AdminIcon";

type AdminStatCardProps = {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon?: AdminIconName;
  trend?: {
    value: string;
    positive?: boolean;
  };
  className?: string;
};

export function AdminStatCard({
  label,
  value,
  detail,
  icon,
  trend,
  className,
}: AdminStatCardProps) {
  return (
    <Card variant="outlined" padding="md" className={cn("relative", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="type-label-sm uppercase text-on-surface-variant">
          {label}
        </p>
        {icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xs bg-primary/10 text-primary">
            <AdminIcon name={icon} className="h-4.5 w-4.5" />
          </span>
        ) : null}
      </div>
      <p className="mt-4 font-sans text-3xl leading-none font-bold tracking-tight text-on-surface">
        {value}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {trend ? (
          <span
            className={cn(
              "type-label-sm inline-flex items-center gap-1 rounded-xs px-1.5 py-0.5",
              trend.positive === false
                ? "bg-error/10 text-error"
                : "bg-primary/10 text-primary",
            )}
          >
            {trend.value}
          </span>
        ) : null}
        {detail ? (
          <p className="type-body-sm text-on-surface-variant">{detail}</p>
        ) : null}
      </div>
    </Card>
  );
}
