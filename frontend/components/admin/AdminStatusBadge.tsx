import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";

export type AdminStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rejected"
  | "published"
  | "draft"
  | "active"
  | "hidden"
  | "invited"
  | "suspended";

const statusConfig: Record<
  AdminStatus,
  { label: string; tone: "neutral" | "primary" | "secondary" | "danger"; dot: string }
> = {
  pending: {
    label: "Pending",
    tone: "secondary",
    dot: "bg-secondary",
  },
  confirmed: {
    label: "Confirmed",
    tone: "primary",
    dot: "bg-primary",
  },
  completed: {
    label: "Completed",
    tone: "neutral",
    dot: "bg-outline",
  },
  cancelled: {
    label: "Cancelled",
    tone: "danger",
    dot: "bg-error",
  },
  rejected: {
    label: "Rejected",
    tone: "danger",
    dot: "bg-error",
  },
  published: {
    label: "Published",
    tone: "primary",
    dot: "bg-primary",
  },
  draft: {
    label: "Draft",
    tone: "neutral",
    dot: "bg-outline",
  },
  active: {
    label: "Active",
    tone: "primary",
    dot: "bg-primary",
  },
  hidden: {
    label: "Hidden",
    tone: "neutral",
    dot: "bg-outline",
  },
  invited: {
    label: "Invited",
    tone: "secondary",
    dot: "bg-secondary",
  },
  suspended: {
    label: "Suspended",
    tone: "danger",
    dot: "bg-error",
  },
};

export function AdminStatusBadge({
  status,
  label,
  className,
}: {
  status: AdminStatus;
  label?: string;
  className?: string;
}) {
  const config = statusConfig[status];
  return (
    <Badge tone={config.tone} className={cn("gap-1.5", className)}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {label ?? config.label}
    </Badge>
  );
}
