"use client";

import { useMemo, useState } from "react";
import Link from "@/components/ui/AppLink";
import { getAdminNavigation } from "@/config/admin";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { cn } from "@/lib/cn";
import { AdminIcon } from "./AdminIcon";

export function AdminQuickSearch({
  roles,
  permissions = [],
  className,
}: {
  roles: readonly string[];
  permissions?: readonly string[];
  className?: string;
}) {
  const website = useWebsiteConfig();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () =>
      getAdminNavigation(roles, website.features, permissions).flatMap(
        (group) => group.items,
      ),
    [roles, permissions, website.features],
  );
  const normalized = query.trim().toLowerCase();
  const results = normalized
    ? items.filter((item) =>
        `${item.label} ${item.description}`.toLowerCase().includes(normalized),
      )
    : items;

  return (
    <div className={cn("relative", className)}>
      <AdminIcon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-outline"
      />
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            event.currentTarget.blur();
          }
        }}
        placeholder="Search workspace…"
        aria-label="Search admin pages"
        className="type-body-sm h-9 w-full rounded-xs border border-outline-variant/70 bg-surface-lowest pr-3 pl-9 text-on-surface placeholder:text-outline/80 focus:border-primary focus:outline-none"
      />

      {open ? (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className="absolute top-full right-0 z-50 mt-2 w-72 overflow-hidden rounded-xs border border-outline-variant/60 bg-surface-lowest shadow-warm"
        >
          {results.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto p-1.5">
              {results.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => {
                      setQuery("");
                      setOpen(false);
                    }}
                    className="flex items-start gap-3 rounded-xs px-3 py-2.5 transition-colors hover:bg-surface-low"
                  >
                    <AdminIcon
                      name={item.icon}
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    />
                    <span className="min-w-0">
                      <span className="type-label-md block uppercase text-on-surface">
                        {item.label}
                      </span>
                      <span className="type-body-sm block truncate text-on-surface-variant">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="type-body-sm px-4 py-6 text-center text-on-surface-variant">
              No pages match “{query}”.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
