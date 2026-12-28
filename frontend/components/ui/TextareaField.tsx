import type { ComponentProps, Ref } from "react";
import { cn } from "@/lib/cn";

type TextareaFieldProps = Omit<ComponentProps<"textarea">, "className"> & {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  textareaClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export function TextareaField({
  id,
  label,
  hint,
  error,
  className,
  textareaClassName,
  ref,
  ...props
}: TextareaFieldProps) {
  const textareaId = id ?? props.name;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={textareaId}
          className="type-label-md uppercase text-on-surface-variant"
        >
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={textareaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        className={cn(
          "type-body-md min-h-24 w-full resize-y rounded-xs border border-outline-variant bg-surface-lowest px-3.5 py-2.5 text-on-surface placeholder:text-outline/80 transition-colors duration-150 ease-out focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
          error && "border-error focus:border-error",
          textareaClassName,
        )}
        {...props}
      />
      {error ? (
        <p id={`${textareaId}-error`} className="type-body-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="type-body-sm text-on-surface-variant">{hint}</p>
      ) : null}
    </div>
  );
}
