import type { ComponentProps, ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";

type InputFieldProps = Omit<ComponentProps<"input">, "className"> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  inputClassName?: string;
  tone?: "default" | "on-dark";
  ref?: Ref<HTMLInputElement>;
};

export function InputField({
  id,
  label,
  hint,
  error,
  icon,
  trailing,
  className,
  inputClassName,
  tone = "default",
  ref,
  ...props
}: InputFieldProps) {
  const inputId = id ?? props.name;
  const dark = tone === "on-dark";

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={inputId}
          className={cn(
            "type-label-md uppercase",
            dark ? "text-surface-lowest/80" : "text-on-surface-variant",
          )}
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        {icon ? (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2",
              dark ? "text-surface-lowest/70" : "text-outline",
            )}
          >
            {icon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(
            "type-body-md h-11 w-full rounded-xs border px-3.5 transition-colors duration-150 ease-out focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
            icon ? "pl-10" : false,
            dark
              ? "border-surface-lowest/25 bg-surface-lowest/10 text-surface-lowest placeholder:text-surface-lowest/60 focus:border-surface-lowest"
              : "border-outline-variant bg-surface-lowest text-on-surface placeholder:text-outline/80 focus:border-primary",
            error && "border-error focus:border-error",
            inputClassName,
          )}
          {...props}
        />
        {trailing ? (
          <span className="absolute top-1/2 right-2 -translate-y-1/2">
            {trailing}
          </span>
        ) : null}
      </div>
      {error ? (
        <p
          id={`${inputId}-error`}
          className={cn(
            "type-body-sm",
            dark ? "text-secondary-container" : "text-error",
          )}
        >
          {error}
        </p>
      ) : hint ? (
        <p
          className={cn(
            "type-body-sm",
            dark ? "text-surface-lowest/65" : "text-on-surface-variant",
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
