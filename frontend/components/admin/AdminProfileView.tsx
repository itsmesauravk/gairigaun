"use client";

import { useState, type FormEvent } from "react";
import { useAdminSession } from "@/lib/auth/session";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type { AuthUser } from "@/lib/auth/backend";
import { formatIsoDate } from "@/lib/format";
import { AdminAvatar } from "./AdminAvatar";
import { AdminSectionCard } from "./AdminSectionCard";

const roleLabels: Record<string, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  user: "User",
};

export function AdminProfileView({ user: initialUser }: { user: AuthUser }) {
  const { refreshUser } = useAdminSession();
  const [user, setUser] = useState(initialUser);
  const [displayName, setDisplayName] = useState(initialUser.displayName);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const isSuperAdmin = user.roles.includes("super_admin");

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      toast.error("Enter a display name.");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await adminFetch<AuthUser>("profile", {
        method: "PATCH",
        body: JSON.stringify({ displayName: trimmed }),
      });
      setUser(updated);
      setDisplayName(updated.displayName);
      toast.success("Profile updated.");
      void refreshUser();
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update your profile."),
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPassword) {
      toast.error("Enter your current password.");
      return;
    }
    if (newPassword.length < 10) {
      toast.error("Use at least 10 characters for the new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      await adminFetch<AuthUser>("profile", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update your password."),
      );
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <AdminSectionCard
        title="Profile details"
        description="Update the name shown across the admin workspace."
      >
        <div className="mb-5 flex items-center gap-3 rounded-xs border border-outline-variant/60 bg-surface-low p-4">
          <AdminAvatar
            name={user.displayName}
            size="lg"
            tone={isSuperAdmin ? "secondary" : "primary"}
          />
          <div className="min-w-0">
            <p className="type-title-md truncate text-on-surface">
              {user.displayName}
            </p>
            <p className="type-body-sm truncate text-on-surface-variant">
              {user.email}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {user.roles.map((role) => (
                <Badge
                  key={role}
                  tone={role === "super_admin" ? "secondary" : "primary"}
                >
                  {roleLabels[role] ?? role}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4" noValidate>
          <InputField
            label="Display name"
            name="displayName"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={100}
            required
            disabled={savingProfile}
          />
          <InputField
            label="Email address"
            name="email"
            value={user.email}
            readOnly
            disabled
            hint="Your email address is used to sign in and cannot be changed here."
          />
          <dl className="grid gap-3 rounded-xs border border-outline-variant/60 bg-surface-low p-4 sm:grid-cols-2">
            <div>
              <dt className="type-label-sm uppercase text-on-surface-variant">
                Account created
              </dt>
              <dd className="type-body-sm mt-1 text-on-surface">
                {formatIsoDate(user.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="type-label-sm uppercase text-on-surface-variant">
                Status
              </dt>
              <dd className="type-body-sm mt-1 text-on-surface">
                {user.isActive ? "Active" : "Inactive"}
              </dd>
            </div>
          </dl>
          <div>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={savingProfile}
              iconLeft={
                savingProfile ? (
                  <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
                ) : undefined
              }
            >
              {savingProfile ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </form>
      </AdminSectionCard>

      <AdminSectionCard
        title="Change password"
        description="Choose a new password of at least 10 characters."
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          <InputField
            label="Current password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            disabled={savingPassword}
          />
          <InputField
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            hint="Use at least 10 characters."
            required
            disabled={savingPassword}
          />
          <InputField
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            disabled={savingPassword}
          />
          <div>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={savingPassword}
              iconLeft={
                savingPassword ? (
                  <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
                ) : undefined
              }
            >
              {savingPassword ? "Updating…" : "Update password"}
            </Button>
          </div>
        </form>
      </AdminSectionCard>
    </div>
  );
}
