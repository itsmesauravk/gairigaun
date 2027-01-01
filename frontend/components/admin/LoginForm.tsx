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
  ClockIcon,
  EyeIcon,
  EyeOffIcon,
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
  resendOtpWithBackend,
  verifyOtpWithBackend,
} from "@/lib/auth/backend";

const errorMessages: Record<string, string> = {
  expired: "Your admin session has expired. Please sign in again.",
  session: "Your admin session has expired. Please sign in again.",
  forbidden: "That account does not have admin access.",
};

type LoginStep = "credentials" | "otp";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

function emptyOtp(): string[] {
  return Array.from({ length: OTP_LENGTH }, () => "");
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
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
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(emptyOtp);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const otp = otpDigits.join("");
  const [error, setError] = useState<string | null>(initialError);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    null,
  );
  const [now, setNow] = useState(() => Date.now());
  const busyRef = useRef(false);
  const autoSubmittedRef = useRef("");
  const submitOtpRef = useRef<() => Promise<void>>(async () => {});

  const expiresInSeconds =
    otpExpiresAt === null
      ? null
      : Math.max(0, Math.ceil((otpExpiresAt - now) / 1000));
  const resendWaitSeconds =
    resendAvailableAt === null
      ? 0
      : Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));
  const otpExpired = expiresInSeconds !== null && expiresInSeconds <= 0;

  useEffect(() => {
    if (step !== "otp") return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step !== "otp") return;
    const timer = window.setTimeout(() => {
      otpInputRefs.current[0]?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    submitOtpRef.current = submitOtp;
  });

  useEffect(() => {
    if (step !== "otp" || submitting || otp.length !== OTP_LENGTH) return;
    if (otpExpired) return;
    const key = `${challengeToken}:${otp}`;
    if (autoSubmittedRef.current === key) return;
    autoSubmittedRef.current = key;
    void submitOtpRef.current();
  }, [otp, step, submitting, challengeToken, otpExpired]);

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
    focusOtpInput(lastFilled < OTP_LENGTH - 1 ? lastFilled + 1 : lastFilled);
  }

  function handleOtpChange(index: number, event: ChangeEvent<HTMLInputElement>) {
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

  function startOtpStep(token: string, expiresIn: number) {
    const nowMs = Date.now();
    setChallengeToken(token);
    setOtpDigits(emptyOtp());
    autoSubmittedRef.current = "";
    setOtpExpiresAt(nowMs + Math.max(1, expiresIn) * 1000);
    setResendAvailableAt(nowMs + RESEND_COOLDOWN_SECONDS * 1000);
    setNow(nowMs);
    setError(null);
    setStep("otp");
  }

  function backToCredentials() {
    setStep("credentials");
    setChallengeToken("");
    setOtpDigits(emptyOtp());
    autoSubmittedRef.current = "";
    setOtpExpiresAt(null);
    setResendAvailableAt(null);
    setError(null);
  }

  async function submitCredentials() {
    setError(null);
    try {
      const result = await loginWithBackend(email.trim(), password);
      if (!result.ok) {
        const message =
          result.message || "Unable to sign in. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }

      if (isLoginChallenge(result.data)) {
        startOtpStep(result.data.challengeToken, result.data.expiresIn);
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
    } catch {
      const message = "Unable to reach the server. Please try again.";
      setError(message);
      toast.error(message);
    }
  }

  async function submitOtp() {
    if (busyRef.current || resending) return;
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    if (otpExpired) {
      setError("This code has expired. Request a new code to continue.");
      return;
    }

    busyRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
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
    } catch {
      const message = "Unable to reach the server. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  async function resendCode() {
    if (resending || busyRef.current || !challengeToken) return;
    if (resendWaitSeconds > 0) return;
    setResending(true);
    setError(null);
    try {
      const result = await resendOtpWithBackend(challengeToken);
      if (!result.ok) {
        if (result.status === 401) {
          backToCredentials();
          const message =
            "Your verification session expired. Please sign in again.";
          setError(message);
          toast.error(message);
          return;
        }
        const message =
          result.message || "Unable to send a new code. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }
      startOtpStep(result.data.challengeToken, result.data.expiresIn);
      otpInputRefs.current[0]?.focus();
      toast.success("A new verification code has been sent.");
    } catch {
      const message = "Unable to reach the server. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setResending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (step === "credentials") {
      if (!email.trim() || !password) {
        setError("Enter your email and password.");
        return;
      }
      if (busyRef.current) return;
      busyRef.current = true;
      setSubmitting(true);
      try {
        await submitCredentials();
      } finally {
        busyRef.current = false;
        setSubmitting(false);
      }
      return;
    }

    await submitOtp();
  }

  const busy = submitting || resending;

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
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            icon={<ShieldCheckIcon className="h-4 w-4" />}
            inputClassName="pr-11"
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={submitting}
                className="flex h-8 w-8 items-center justify-center rounded-xs text-outline transition-colors hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            }
            required
            disabled={submitting}
          />
        </>
      ) : (
        <>
          <div className="space-y-2">
            <p className="type-title-md text-on-surface">Verify it&apos;s you</p>
            <p className="type-body-sm text-on-surface-variant">
              We sent a 6-digit code to{" "}
              <span className="font-medium text-on-surface">
                {email.trim()}
              </span>
              . Enter it below to finish signing in.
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
                  disabled={busy}
                  required={index === 0}
                  className="type-title-md h-12 w-full min-w-0 rounded-xs border border-outline-variant bg-surface-lowest text-center font-mono text-on-surface transition-colors placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:opacity-60 sm:h-14"
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span
                className={`type-body-sm inline-flex items-center gap-1.5 ${
                  otpExpired ? "text-error" : "text-on-surface-variant"
                }`}
              >
                <ClockIcon className="h-3.5 w-3.5" />
                {otpExpired
                  ? "Code expired"
                  : expiresInSeconds !== null
                    ? `Code expires in ${formatCountdown(expiresInSeconds)}`
                    : "Code expires shortly"}
              </span>
              <button
                type="button"
                onClick={resendCode}
                disabled={resending || submitting || resendWaitSeconds > 0}
                className="type-label-sm uppercase text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resending
                  ? "Sending…"
                  : resendWaitSeconds > 0
                    ? `Resend in ${resendWaitSeconds}s`
                    : "Resend code"}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={backToCredentials}
            disabled={busy}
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
        disabled={busy || (step === "otp" && otpExpired)}
        iconRight={
          busy ? (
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
