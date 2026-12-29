"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export type AdminTab = {
  id: string;
  label: string;
  count?: number;
};

type AdminTabsProps = {
  tabs: AdminTab[];
  value: string;
  onChange: (id: string) => void;
  variant?: "underline" | "pill";
  ariaLabel?: string;
  className?: string;
};

export function AdminTabs({
  tabs,
  value,
  onChange,
  variant = "underline",
  ariaLabel = "Tabs",
  className,
}: AdminTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (
      event.key !== "ArrowRight" &&
      event.key !== "ArrowLeft" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    const nextTab = tabs[nextIndex];
    onChange(nextTab.id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    buttons?.[nextIndex]?.focus();
  }

  if (variant === "pill") {
    return (
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "inline-flex flex-wrap items-center gap-1 rounded-xs border border-outline-variant/60 bg-surface-low p-1",
          className,
        )}
      >
        {tabs.map((tab, index) => {
          const active = tab.id === value;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "type-label-sm inline-flex items-center gap-2 rounded-xs px-3 py-2 uppercase transition-colors duration-150",
                active
                  ? "bg-surface-lowest text-primary shadow-soft"
                  : "text-on-surface-variant hover:text-on-surface",
              )}
            >
              {tab.label}
              {typeof tab.count === "number" ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                    active
                      ? "bg-primary/10 text-primary"
                      : "bg-surface-container text-on-surface-variant",
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-outline-variant/60",
        className,
      )}
    >
      {tabs.map((tab, index) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "type-label-sm -mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 uppercase transition-colors duration-150",
              active
                ? "border-primary text-primary"
                : "border-transparent text-on-surface-variant hover:border-outline-variant hover:text-on-surface",
            )}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                  active
                    ? "bg-primary/10 text-primary"
                    : "bg-surface-container text-on-surface-variant",
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
