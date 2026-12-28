import type { ComponentProps, ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "./icons";

type SelectFieldProps = Omit<ComponentProps<"select">, "className"> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  className?: string;
  selectClassName?: string;
  ref?: Ref<HTMLSelectElement>;
};

export function SelectField({
  id,
  label,
  hint,
  error,
  icon,
  className,
  selectClassName,
  children,
  ref,
  ...props
}: SelectFieldProps) {
  const selectId = id ?? props.name;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={selectId}
          className="type-label-md uppercase text-on-surface-variant"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        {icon ? (
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-outline"
          >
            {icon}
          </span>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className={cn(
            "type-body-md h-11 w-full appearance-none rounded-xs border border-outline-variant bg-surface-lowest px-3.5 pr-9 text-on-surface transition-colors duration-150 ease-out focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
            icon ? "pl-10" : false,
            error && "border-error focus:border-error",
            selectClassName,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-outline" />
      </div>
      {error ? (
        <p id={`${selectId}-error`} className="type-body-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="type-body-sm text-on-surface-variant">{hint}</p>
      ) : null}
    </div>
  );
}
