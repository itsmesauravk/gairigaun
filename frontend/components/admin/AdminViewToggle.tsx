"use client";

import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/cn";

export type AdminViewMode = "cards" | "table";

export function AdminViewToggle({
  value,
  onChange,
}: {
  value: AdminViewMode;
  onChange: (value: AdminViewMode) => void;
}) {
  const options = [
    { id: "cards" as const, label: "Cards", title: "Card view", icon: LayoutGrid },
    { id: "table" as const, label: "Table", title: "Table view", icon: List },
  ];

  return (
    <div
      role="group"
      aria-label="Display layout"
      className="inline-flex items-center gap-1 rounded-xs border border-outline-variant/60 bg-surface-low p-1"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            title={option.title}
            className={cn(
              "type-label-sm inline-flex items-center gap-1.5 rounded-xs px-2.5 py-2 uppercase transition-colors duration-150",
              active
                ? "bg-surface-lowest text-primary shadow-soft"
                : "text-on-surface-variant hover:text-on-surface",
            )}
          >
            <Icon aria-hidden className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
