import type { ReactNode } from "react";
import type { AdminIconName } from "@/config/admin";
import { AdminIcon } from "./AdminIcon";

type AdminEmptyStateProps = {
  icon?: AdminIconName;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function AdminEmptyState({
  icon = "inbox",
  title,
  description,
  action,
}: AdminEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
        <AdminIcon name={icon} className="h-5 w-5" />
      </span>
      <h3 className="type-title-md mt-4 text-on-surface">{title}</h3>
      {description ? (
        <p className="type-body-sm mt-1 max-w-sm text-on-surface-variant">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
