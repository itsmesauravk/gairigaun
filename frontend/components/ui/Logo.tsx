import { cn } from "@/lib/cn";
import { LeafIcon } from "./icons";

type LogoProps = {
  tone?: "dark" | "light";
  className?: string;
  compact?: boolean;
};

export function Logo({ tone = "dark", className, compact = false }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5",
        tone === "light" ? "text-surface-lowest" : "text-on-surface",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
          tone === "light"
            ? "border-surface-lowest/40"
            : "border-primary/30 text-primary",
        )}
      >
        <LeafIcon className="h-4.5 w-4.5" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif text-[23px] font-semibold tracking-[0.01em]",
            compact && "text-[19px]",
          )}
        >
          Gairigaun
        </span>
        <span
          className={cn(
            "type-label-sm mt-1 text-[10px] uppercase tracking-[0.3em]",
            tone === "light" ? "text-surface-lowest/70" : "text-secondary",
          )}
        >
          Eco Regency
        </span>
      </span>
    </span>
  );
}
