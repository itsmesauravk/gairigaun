"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "@/components/ui/AppLink";
import { useNavigate, useSearchParams } from "react-router-dom";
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
import { isAdminUser, safeAdminRedirect } from "@/lib/auth/constants";
import {
  isLoginChallenge,
  loginWithBackend,
  logoutWithBackend,
  verifyOtpWithBackend,
} from "@/lib/auth/backend";

const errorMessages: Record<string, string> = {
  expired: "Your admin session has expired. Please sign in again.",
  session: "Your admin session has expired. Please sign in again.",
  forbidden: "That account does not have admin access.",
};

type LoginStep = "credentials" | "otp";

const OTP_LENGTH = 6;

function emptyOtp(): string[] {
  return Array.from({ length: OTP_LENGTH }, () => "");
}

export function LoginForm() {
  const website = useWebsiteConfig();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeAdminRedirect(searchParams.get("next"));
  const errorCode = searchParams.get("error");
  const initialError = errorCode
    ? (errorMessages[errorCode] ?? "Please sign in to continue.")
    : null;

  const [step, setStep] = useState<LoginStep>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(emptyOtp);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const otp = otpDigits.join("");
  const [error, setError] = useState<string | null>(initialError);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (step !== "otp") return;
    const timer = window.setTimeout(() => {
      otpInputRefs.current[0]?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [step]);

  function focusOtpInput(index: number) {
    const target = Math.max(0, Math.min(index, OTP_LENGTH - 1));
    const input = otpInputRefs.current[target];
    input?.focus();
    input?.select();
  }

  function applyOtpDigits(rawDigits: string, startIndex: number) {
    const digits = rawDigits.replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!digits) return;
    setOtpDigits((current) => {
      const next = [...current];
      for (
        let offset = 0;
        offset < digits.length && startIndex + offset < OTP_LENGTH;
        offset += 1
      ) {
        next[startIndex + offset] = digits[offset];
      }
      return next;
    });
    const lastFilled = Math.min(startIndex + digits.length - 1, OTP_LENGTH - 1);
    focusOtpInput(
      lastFilled < OTP_LENGTH - 1 ? lastFilled + 1 : lastFilled,
    );
  }

  function handleOtpChange(
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const raw = event.target.value.replace(/\D/g, "");
    if (!raw) {
      setOtpDigits((current) => {
        const next = [...current];
        next[index] = "";
        return next;
      });
      return;
    }
    if (raw.length > 1) {
      applyOtpDigits(raw, raw.length >= OTP_LENGTH ? 0 : index);
      return;
    }
    setOtpDigits((current) => {
      const next = [...current];
      next[index] = raw;
      return next;
    });
    focusOtpInput(index + 1);
  }

  function handleOtpKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (otpDigits[index]) {
        setOtpDigits((current) => {
          const next = [...current];
          next[index] = "";
          return next;
        });
      } else if (index > 0) {
        setOtpDigits((current) => {
          const next = [...current];
          next[index - 1] = "";
          return next;
        });
        focusOtpInput(index - 1);
      }
      return;
    }

    if (event.key === "Delete") {
      event.preventDefault();
      setOtpDigits((current) => {
        const next = [...current];
        next[index] = "";
        return next;
      });
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusOtpInput(index - 1);
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusOtpInput(index + 1);
      return;
    }

    if (event.key.length === 1 && /^\d$/.test(event.key)) {
      event.preventDefault();
      setOtpDigits((current) => {
        const next = [...current];
        next[index] = event.key;
        return next;
      });
      focusOtpInput(index + 1);
    }
  }

  function handleOtpPaste(
    index: number,
    event: ClipboardEvent<HTMLInputElement>,
  ) {
    event.preventDefault();
    const digits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!digits) return;
    applyOtpDigits(digits, digits.length === OTP_LENGTH ? 0 : index);
  }

  function completeSignIn(displayName?: string) {
    toast.success(
      displayName ? `Welcome back, ${displayName}` : "Welcome back",
    );
    navigate(next, { replace: true });
  }

  async function submitCredentials() {
    const result = await loginWithBackend(email.trim(), password);
    if (!result.ok) {
      const message =
        result.message || "Unable to sign in. Please try again.";
      setError(message);
      toast.error(message);
      return;
    }

    if (isLoginChallenge(result.data)) {
      setChallengeToken(result.data.challengeToken);
      setOtpDigits(emptyOtp());
      setError(null);
      setStep("otp");
      return;
    }

    if (!isAdminUser(result.data.user)) {
      await logoutWithBackend();
      const message = "This account does not have admin access.";
      setError(message);
      toast.error(message);
      return;
    }

    completeSignIn(result.data.user?.displayName);
  }

  async function submitOtp() {
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    const result = await verifyOtpWithBackend(challengeToken, otp);
    if (!result.ok) {
      const message =
        result.message || "Unable to verify the code. Please try again.";
      setError(message);
      toast.error(message);
      return;
    }

    if (!isAdminUser(result.data.user)) {
      await logoutWithBackend();
      const message = "This account does not have admin access.";
      setError(message);
      toast.error(message);
      return;
    }

    completeSignIn(result.data.user?.displayName);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (step === "credentials") {
      if (!email.trim() || !password) {
        setError("Enter your email and password.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (step === "credentials") {
        await submitCredentials();
      } else {
        await submitOtp();
      }
    } catch {
      const message = "Unable to reach the server. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function backToCredentials() {
    setStep("credentials");
    setChallengeToken("");
    setOtpDigits(emptyOtp());
    setError(null);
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

      {step === "credentials" ? (
        <>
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
        </>
      ) : (
        <>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-low px-4 py-3">
            <p className="type-label-sm uppercase text-outline">
              One-time password
            </p>
            <p className="type-body-sm mt-1 text-on-surface-variant">
              Enter the 6-digit verification code to finish signing in as{" "}
              <span className="text-on-surface">{email.trim()}</span>.
            </p>
            <p className="type-body-sm mt-2 text-on-surface-variant">
              We&apos;ve emailed a fresh 6-digit verification code to{" "}
              <span className="text-on-surface">{email.trim()}</span>. Check
              your inbox and spam folder — the code expires shortly.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span
              id="otp-code-label"
              className="type-label-md uppercase text-on-surface-variant"
            >
              Verification code
            </span>
            <div
              role="group"
              aria-labelledby="otp-code-label"
              className="grid grid-cols-6 gap-2"
            >
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    otpInputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={OTP_LENGTH}
                  value={digit}
                  onChange={(event) => handleOtpChange(index, event)}
                  onKeyDown={(event) => handleOtpKeyDown(index, event)}
                  onPaste={(event) => handleOtpPaste(index, event)}
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label={`Verification code digit ${index + 1} of ${OTP_LENGTH}`}
                  disabled={submitting}
                  required={index === 0}
                  className="type-title-md h-14 w-full min-w-0 rounded-xs border border-outline-variant bg-surface-lowest text-center font-mono text-on-surface transition-colors placeholder:text-outline focus:border-primary focus:outline-none disabled:opacity-60"
                />
              ))}
            </div>
            <p className="type-body-sm text-on-surface-variant">
              Enter each digit or paste the full 6-digit code.
            </p>
          </div>

          <button
            type="button"
            onClick={backToCredentials}
            disabled={submitting}
            className="type-label-sm uppercase text-primary hover:underline disabled:opacity-50"
          >
            ← Use a different account
          </button>
        </>
      )}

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
        {submitting
          ? step === "credentials"
            ? "Signing in…"
            : "Verifying…"
          : step === "credentials"
            ? "Sign in"
            : "Verify & continue"}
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
