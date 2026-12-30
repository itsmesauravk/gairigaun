"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { AdminIcon } from "./AdminIcon";
import { AdminSectionCard } from "./AdminSectionCard";

const qrCells = Array.from({ length: 121 }, (_, index) => {
  const row = Math.floor(index / 11);
  const column = index % 11;
  const finder =
    (row < 3 && column < 3) ||
    (row < 3 && column > 7) ||
    (row > 7 && column < 3);
  return finder || (row * 7 + column * 11 + (row ^ column)) % 5 < 2;
});

const backupCodes = [
  "GAIR-7K2M",
  "GAIR-9P4X",
  "GAIR-3N8Q",
  "GAIR-5V1T",
  "GAIR-8R6L",
  "GAIR-2D4W",
];

export function AdminSecurityView() {
  const [code, setCode] = useState("");

  function handleDummyAction(message: string) {
    toast.info(message, {
      description: "Two-factor authentication is a placeholder for now.",
    });
  }

  return (
    <div className="space-y-5">
      <Card
        variant="outlined"
        padding="md"
        className="flex flex-wrap items-center justify-between gap-4 bg-surface-low"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xs bg-primary/10 text-primary">
            <AdminIcon name="shield" className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="type-title-md text-on-surface">
                Two-factor authentication
              </p>
              <Badge tone="secondary">Coming soon</Badge>
              <Badge tone="neutral">Not enabled</Badge>
            </div>
            <p className="type-body-sm mt-1 max-w-xl text-on-surface-variant">
              Add an extra verification step when signing in to the admin
              workspace. This page is a dummy preview until the backend flow is
              connected.
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          iconLeft={<AdminIcon name="lock" className="h-3.5 w-3.5" />}
          onClick={() =>
            handleDummyAction("Authenticator setup is not available yet.")
          }
        >
          Enable 2FA
        </Button>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <AdminSectionCard
          title="Authenticator app"
          description="Scan the placeholder code with an authenticator app, then enter the six-digit code."
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div
              role="img"
              aria-label="Placeholder authenticator QR code"
              className="grid h-40 w-40 shrink-0 grid-cols-11 gap-0.5 rounded-xs border border-outline-variant/60 bg-surface-lowest p-3"
            >
              {qrCells.map((filled, index) => (
                <span
                  key={index}
                  className={
                    filled ? "rounded-[1px] bg-on-surface" : "bg-transparent"
                  }
                />
              ))}
            </div>
            <div className="min-w-0 flex-1 space-y-4">
              <ol className="type-body-sm list-decimal space-y-2 pl-5 text-on-surface-variant">
                <li>Open your authenticator app.</li>
                <li>Scan the placeholder QR code or enter the setup key.</li>
                <li>Enter the six-digit code to finish setup.</li>
              </ol>
              <div className="rounded-xs border border-outline-variant/60 bg-surface-low px-3 py-2.5">
                <p className="type-label-sm uppercase text-outline">
                  Setup key
                </p>
                <p className="type-label-md mt-1 font-mono tracking-[0.12em] text-on-surface">
                  GAIR GAUN DEMO 2FA
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <InputField
                  label="Verification code"
                  name="twoFactorCode"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="w-40"
                />
                <Button
                  variant="outline"
                  size="md"
                  disabled={code.length !== 6}
                  onClick={() =>
                    handleDummyAction("2FA verification is not connected yet.")
                  }
                >
                  Verify &amp; enable
                </Button>
              </div>
            </div>
          </div>
        </AdminSectionCard>

        <AdminSectionCard
          title="Backup codes"
          description="Recovery codes will be available after 2FA is enabled."
        >
          <div className="grid grid-cols-2 gap-2">
            {backupCodes.map((backupCode) => (
              <code
                key={backupCode}
                className="rounded-xs border border-outline-variant/60 bg-surface-low px-3 py-2 text-center font-mono text-xs text-on-surface-variant"
              >
                {backupCode}
              </code>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled
              iconLeft={<AdminIcon name="download" className="h-3.5 w-3.5" />}
            >
              Download codes
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                handleDummyAction("Backup code regeneration is not available yet.")
              }
            >
              Regenerate codes
            </Button>
          </div>
        </AdminSectionCard>
      </div>

      <Card
        variant="outlined"
        padding="md"
        className="flex items-start gap-3 border-dashed bg-surface-low"
      >
        <AdminIcon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        <p className="type-body-sm text-on-surface-variant">
          This is a preview page only. No authenticator secret, backup codes or
          verification step are stored or enforced yet.
        </p>
      </Card>
    </div>
  );
}
