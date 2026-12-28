import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ContainerProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  size?: "default" | "narrow";
  children: ReactNode;
};

export function Container({
  as: Tag = "div",
  size = "default",
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <Tag
      className={cn(
        "mx-auto w-full px-6 md:px-10",
        size === "narrow" ? "max-w-3xl" : "max-w-7xl",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
