"use client";

import { InputField } from "@/components/ui/InputField";
import { AdminIcon } from "./AdminIcon";

type AdminSearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
};

export function AdminSearchField({
  value,
  onChange,
  placeholder = "Search…",
  className,
  ariaLabel = "Search",
}: AdminSearchFieldProps) {
  return (
    <InputField
      type="search"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      icon={<AdminIcon name="search" className="h-4 w-4" />}
      className={className}
    />
  );
}
