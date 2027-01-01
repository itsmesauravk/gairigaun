import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import AppLink from "./AppLink";

type Variant = "primary" | "secondary" | "outline" | "outlineLight" | "ghost" | "inverse";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xs font-sans font-semibold uppercase tracking-[0.16em] transition-all duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-container shadow-soft",
  secondary:
    "bg-secondary text-on-secondary hover:bg-on-secondary-container shadow-soft",
  outline:
    "border border-outline-variant bg-transparent text-on-surface hover:border-primary hover:text-primary",
  outlineLight:
    "border border-on-primary/35 bg-transparent text-on-primary hover:border-on-primary hover:bg-on-primary/10",
  ghost: "text-on-surface hover:bg-surface-container hover:text-primary",
  inverse:
    "bg-surface-lowest text-on-surface hover:bg-surface-container-low shadow-soft",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[11px]",
  md: "h-11 px-6 text-xs",
  lg: "h-12 px-8 text-xs",
};

type SharedProps = {
  variant?: Variant;
  size?: Size;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  className?: string;
  children?: ReactNode;
};

type ButtonAsButton = SharedProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
  };

type ButtonAsAnchor = SharedProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children"> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsAnchor;

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: Pick<SharedProps, "variant" | "size" | "className"> = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  iconLeft,
  iconRight,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = buttonStyles({ variant, size, className });
  const content = (
    <>
      {iconLeft}
      {children}
      {iconRight}
    </>
  );

  if ("href" in props && props.href !== undefined) {
    const { href, ...anchorProps } = props as ButtonAsAnchor;
    return (
      <AppLink href={href} className={classes} {...anchorProps}>
        {content}
      </AppLink>
    );
  }

  const buttonProps = props as ButtonAsButton;
  return (
    <button
      {...buttonProps}
      type={buttonProps.type ?? "button"}
      className={classes}
    >
      {content}
    </button>
  );
}
