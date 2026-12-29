"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { activeClient } from "@/config/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { TextareaField } from "@/components/ui/TextareaField";
import { AdminImageUpload } from "./AdminImageUpload";
import { AdminSectionCard } from "./AdminSectionCard";
import { AdminTabs } from "./AdminTabs";
import { AdminToggle } from "./AdminToggle";

type TabId = "general" | "branding" | "notifications";

const notificationDefaults = [
  {
    id: "new-booking",
    label: "New booking enquiries",
    description: "Email the team when a guest submits a new booking request.",
    checked: true,
  },
  {
    id: "pending-reminder",
    label: "Pending enquiry reminders",
    description: "Send a daily summary of enquiries that still need a response.",
    checked: true,
  },
  {
    id: "weekly-summary",
    label: "Weekly workspace summary",
    description: "A Monday morning digest of bookings, content and team activity.",
    checked: false,
  },
  {
    id: "product-updates",
    label: "Product updates",
    description: "Occasional notes about new admin workspace features.",
    checked: false,
  },
];

type ClientProfile = {
  displayName: string;
  shortName: string;
  description: string;
  email: string;
  phone: string;
  address: string;
};

export function AdminSettingsView() {
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [profile, setProfile] = useState<ClientProfile>({
    displayName: activeClient.displayName,
    shortName: activeClient.shortName,
    description: activeClient.description,
    email: activeClient.admin.contact.email,
    phone: activeClient.admin.contact.phone,
    address: activeClient.admin.contact.address,
  });
  const [notifications, setNotifications] = useState(notificationDefaults);
  const [logo, setLogo] = useState<string>(activeClient.assets.logo);
  const [logoMark, setLogoMark] = useState<string>(activeClient.assets.logoMark);

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile.displayName.trim() || !profile.email.trim()) {
      toast.error("Display name and email are required.");
      return;
    }
    toast.success("Client profile saved (UI preview).");
  }

  function toggleNotification(id: string, checked: boolean) {
    setNotifications((items) =>
      items.map((item) => (item.id === id ? { ...item, checked } : item)),
    );
  }

  return (
    <div className="space-y-5">
      <AdminTabs
        tabs={[
          { id: "general", label: "General" },
          { id: "branding", label: "Branding" },
          { id: "notifications", label: "Notifications" },
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Settings sections"
      />

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {activeTab === "general" ? (
          <AdminSectionCard
            title="Client profile"
            description="Public contact details and workspace identity for the active client."
          >
            <form onSubmit={saveProfile} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  label="Display name"
                  name="displayName"
                  value={profile.displayName}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      displayName: event.target.value,
                    }))
                  }
                />
                <InputField
                  label="Short name"
                  name="shortName"
                  value={profile.shortName}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      shortName: event.target.value,
                    }))
                  }
                />
                <InputField
                  label="Email"
                  name="email"
                  type="email"
                  value={profile.email}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                />
                <InputField
                  label="Phone"
                  name="phone"
                  value={profile.phone}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      phone: event.target.value,
                    }))
                  }
                />
                <InputField
                  label="Address"
                  name="address"
                  value={profile.address}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      address: event.target.value,
                    }))
                  }
                  className="sm:col-span-2"
                />
                <TextareaField
                  label="Description"
                  name="description"
                  value={profile.description}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className="sm:col-span-2"
                />
              </div>
              <div className="flex justify-end border-t border-outline-variant/50 pt-4">
                <Button type="submit" variant="primary" size="md">
                  Save profile
                </Button>
              </div>
            </form>
          </AdminSectionCard>
        ) : null}

        {activeTab === "branding" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <AdminSectionCard
              title="Logo assets"
              description="Used across the admin workspace and client site."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <AdminImageUpload
                  folder="branding"
                  label="Primary logo"
                  description="Sidebar and login page."
                  value={logo}
                  onChange={setLogo}
                  aspect="wide"
                  fit="contain"
                  previewClassName="bg-surface-lowest"
                />
                <AdminImageUpload
                  folder="branding"
                  label="Compact mark"
                  description="Mobile topbar and compact spaces."
                  value={logoMark}
                  onChange={setLogoMark}
                  aspect="wide"
                  fit="contain"
                  previewClassName="bg-surface-lowest"
                />
              </div>
            </AdminSectionCard>

            <AdminSectionCard
              title="Theme colours"
              description="Brand palette applied through the shared design tokens."
            >
              <div className="space-y-3">
                {(
                  [
                    ["Primary", activeClient.theme.primary],
                    ["Secondary", activeClient.theme.secondary],
                    ["Background", activeClient.theme.background],
                  ] as const
                ).map(([label, color]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 rounded-xs border border-outline-variant/60 bg-surface-low px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="h-8 w-8 rounded-xs border border-outline-variant/60"
                        style={{ backgroundColor: color }}
                      />
                      <span className="type-label-md text-on-surface">
                        {label}
                      </span>
                    </div>
                    <code className="type-label-sm uppercase text-on-surface-variant">
                      {color}
                    </code>
                  </div>
                ))}
              </div>
              <p className="type-body-sm mt-4 text-on-surface-variant">
                Update the palette in{" "}
                <code className="font-mono text-xs text-on-surface">
                  config/client.ts
                </code>{" "}
                to re-theme the workspace for another client.
              </p>
            </AdminSectionCard>
          </div>
        ) : null}

        {activeTab === "notifications" ? (
          <AdminSectionCard
            title="Email notifications"
            description="Choose which workspace updates the team receives."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  toast.success("Notification settings saved (UI preview).")
                }
              >
                Save changes
              </Button>
            }
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-outline-variant/40">
              {notifications.map((item) => (
                <li key={item.id} className="px-5 py-4 md:px-6">
                  <AdminToggle
                    checked={item.checked}
                    onChange={(checked) => toggleNotification(item.id, checked)}
                    label={item.label}
                    description={item.description}
                  />
                </li>
              ))}
            </ul>
          </AdminSectionCard>
        ) : null}
      </div>

      <Card
        variant="outlined"
        padding="md"
        className="flex flex-wrap items-center justify-between gap-4 bg-surface-low"
      >
        <div>
          <p className="type-label-md text-on-surface">Active client</p>
          <p className="type-body-sm mt-0.5 text-on-surface-variant">
            {activeClient.displayName} · ID{" "}
            <code className="font-mono text-xs">{activeClient.id}</code>
          </p>
        </div>
        <p className="type-body-sm max-w-md text-on-surface-variant">
          Client-specific settings live in{" "}
          <code className="font-mono text-xs text-on-surface">
            config/client.ts
          </code>{" "}
          so switching clients stays a small, predictable change.
        </p>
      </Card>
    </div>
  );
}
