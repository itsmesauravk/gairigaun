import { cn } from "@/lib/cn";

type AdminAvatarProps = {
  name: string;
  className?: string;
  tone?: "primary" | "secondary" | "neutral";
  size?: "sm" | "md" | "lg";
};

const tones = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/10 text-secondary",
  neutral: "bg-surface-container text-on-surface-variant",
};

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminAvatar({
  name,
  className,
  tone = "primary",
  size = "md",
}: AdminAvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-sans font-semibold tracking-wide",
        tones[tone],
        sizes[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
