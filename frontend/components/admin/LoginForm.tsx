"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import {
  ArrowRightIcon,
  LoaderIcon,
  MailIcon,
  ShieldCheckIcon,
} from "@/components/ui/icons";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { safeAdminRedirect } from "@/lib/auth/constants";

const errorMessages: Record<string, string> = {
  expired: "Your admin session has expired. Please sign in again.",
  session: "Your admin session has expired. Please sign in again.",
  forbidden: "That account does not have admin access.",
};

export function LoginForm() {
  const website = useWebsiteConfig();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeAdminRedirect(searchParams.get("next"));
  const errorCode = searchParams.get("error");
  const initialError = errorCode
    ? (errorMessages[errorCode] ?? "Please sign in to continue.")
    : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await response.json().catch(() => null)) as {
        message?: string;
        user?: { displayName?: string };
      } | null;

      if (!response.ok) {
        const message =
          data?.message ?? "Unable to sign in. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }

      toast.success(
        data?.user?.displayName
          ? `Welcome back, ${data.user.displayName}`
          : "Welcome back",
      );
      router.replace(next);
      router.refresh();
    } catch {
      const message = "Unable to reach the server. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
      {error ? (
        <div
          role="alert"
          className="rounded-xs border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          {error}
        </div>
      ) : null}

      <InputField
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder={`you@${website.id}.com`}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        icon={<MailIcon className="h-4 w-4" />}
        required
        disabled={submitting}
      />

      <InputField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        icon={<ShieldCheckIcon className="h-4 w-4" />}
        required
        disabled={submitting}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={submitting}
        iconRight={
          submitting ? (
            <LoaderIcon className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowRightIcon className="h-4 w-4" />
          )
        }
      >
        {submitting ? "Signing in…" : "Sign in"}
      </Button>

      <p className="type-body-sm text-center text-on-surface-variant">
        <Link href="/" className="text-primary hover:underline">
          ← Back to {website.shortName}
        </Link>
      </p>
    </form>
  );
}

export function LoginFormSkeleton() {
  return (
    <div className="mt-8 space-y-5" aria-hidden>
      <div className="space-y-1.5">
        <div className="h-3.5 w-28 animate-pulse rounded-xs bg-surface-container" />
        <div className="h-11 w-full animate-pulse rounded-xs bg-surface-container" />
      </div>
      <div className="space-y-1.5">
        <div className="h-3.5 w-20 animate-pulse rounded-xs bg-surface-container" />
        <div className="h-11 w-full animate-pulse rounded-xs bg-surface-container" />
      </div>
      <div className="h-12 w-full animate-pulse rounded-xs bg-surface-container" />
    </div>
  );
}
