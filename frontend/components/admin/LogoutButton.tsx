"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { LoaderIcon } from "@/components/ui/icons";
import { AdminIcon } from "./AdminIcon";

type LogoutButtonProps = {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  compact?: boolean;
};

export function LogoutButton({
  variant = "outline",
  size = "sm",
  className,
  compact = false,
}: LogoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      toast.success("Signed out");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out. Please try again.");
      setPending(false);
    }
  }

  if (compact) {
    return (
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={handleLogout}
        disabled={pending}
        aria-label="Sign out"
        title="Sign out"
        iconLeft={
          pending ? (
            <LoaderIcon className="h-4 w-4 animate-spin" />
          ) : (
            <AdminIcon name="logout" className="h-4 w-4" />
          )
        }
      />
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={handleLogout}
      disabled={pending}
      iconRight={
        pending ? (
          <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <AdminIcon name="logout" className="h-3.5 w-3.5" />
        )
      }
    >
      {pending ? "Signing out…" : "Logout"}
    </Button>
  );
}
