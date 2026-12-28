"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { cn } from "@/lib/cn";
import { CloseIcon } from "./icons";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  variant?: "standard" | "alert" | "drawer";
  width?: "sm" | "md" | "lg";
  className?: string;
};

const widths = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "standard",
  width = "md",
  className,
}: ModalProps) {
  const descriptionId = useId();
  const drawer = variant === "drawer";
  const hasHeader = Boolean(title || description);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <div
          className={cn(
            "fixed inset-0 z-[100] flex",
            drawer ? "justify-end" : "items-center justify-center p-4",
          )}
        >
          <Dialog.Overlay className="data-[state=open]:animate-fade-in data-[state=closed]:hidden fixed inset-0 bg-inverse-surface/45 backdrop-blur-[2px]" />
          <Dialog.Content
            data-lenis-prevent
            aria-describedby={description ? descriptionId : undefined}
            className={cn(
              "relative z-10 flex flex-col overflow-hidden bg-surface-lowest text-on-surface shadow-warm focus:outline-none",
              drawer
                ? "data-[state=open]:animate-drawer-enter data-[state=closed]:animate-drawer-exit h-full w-full max-w-sm"
                : cn(
                    "data-[state=open]:animate-surface-enter data-[state=closed]:hidden max-h-[calc(100svh-2rem)] w-full rounded-xs",
                    widths[width],
                  ),
              className,
            )}
          >
            <div className="flex min-h-0 flex-1 flex-col">
              {hasHeader ? (
                <div className="flex items-start justify-between gap-6 border-b border-outline-variant/50 px-6 py-5">
                  <div>
                    <Dialog.Title className="type-headline-sm text-on-surface">
                      {title ?? "Dialog"}
                    </Dialog.Title>
                    {description ? (
                      <Dialog.Description
                        id={descriptionId}
                        className="type-body-sm mt-1 text-on-surface-variant"
                      >
                        {description}
                      </Dialog.Description>
                    ) : null}
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close"
                      className="-mr-1 shrink-0 rounded-xs p-1.5 text-on-surface-variant transition-colors duration-150 hover:bg-surface-container hover:text-on-surface"
                    >
                      <CloseIcon className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>
              ) : (
                <>
                  <Dialog.Title className="sr-only">Dialog</Dialog.Title>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close"
                      className="absolute top-4 right-4 z-10 rounded-xs p-1.5 text-on-surface-variant transition-colors duration-150 hover:bg-surface-container hover:text-on-surface"
                    >
                      <CloseIcon className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </>
              )}

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
                {children}
              </div>

              {footer ? (
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-outline-variant/50 bg-surface-low px-6 py-4">
                  {footer}
                </div>
              ) : null}
            </div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
