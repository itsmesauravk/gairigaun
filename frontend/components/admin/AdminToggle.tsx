"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

type AdminToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
};

export function AdminToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: AdminToggleProps) {
  const id = useId();

  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      {label || description ? (
        <div className="min-w-0">
          {label ? (
            <label
              htmlFor={id}
              className="type-title-md block cursor-pointer text-on-surface"
            >
              {label}
            </label>
          ) : null}
          {description ? (
            <p className="type-body-sm mt-0.5 text-on-surface-variant">
              {description}
            </p>
          ) : null}
        </div>
      ) : null}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label ? undefined : "Toggle"}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "border-primary bg-primary"
            : "border-outline-variant bg-surface-container",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "inline-block h-4 w-4 rounded-full bg-surface-lowest shadow-soft transition-transform duration-200",
            checked ? "translate-x-[22px]" : "translate-x-[3px]",
          )}
        />
      </button>
    </div>
  );
}
