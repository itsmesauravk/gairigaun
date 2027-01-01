"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  useRefreshWebsiteConfig,
  useWebsiteConfig,
} from "@/components/site/WebsiteConfigProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { TextareaField } from "@/components/ui/TextareaField";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type { SettingsResponse } from "@/lib/admin/types";
import {
  websiteEventsCopyKeys,
  websiteIntroCopyKeys,
  type WebsiteEventsCopy,
  type WebsiteEventsCopyKey,
  type WebsiteIntroCopy,
  type WebsiteIntroCopyKey,
} from "@/lib/site-config/types";
import { AdminImageUpload } from "./AdminImageUpload";
import { AdminSectionCard } from "./AdminSectionCard";
import { AdminTabs } from "./AdminTabs";
import { AdminToggle } from "./AdminToggle";

type TabId = "general" | "branding" | "intro" | "events" | "notifications";

type IntroCopyField = {
  key: WebsiteIntroCopyKey;
  label: string;
  hint?: string;
  multiline?: boolean;
};

const introCopyGroups: {
  title: string;
  description: string;
  fields: IntroCopyField[];
}[] = [
  {
    title: "Heading and story",
    description:
      "The \"Welcome to the hills\" section shown on the home page and the about page.",
    fields: [
      { key: "eyebrow", label: "Eyebrow" },
      { key: "title", label: "Section title" },
      {
        key: "paragraph1",
        label: "First paragraph",
        hint: "Use {locality}, {shortName} and {site} as placeholders.",
        multiline: true,
      },
      { key: "paragraph2", label: "Second paragraph", multiline: true },
    ],
  },
  {
    title: "Facts",
    description: "The four short facts shown under the story.",
    fields: [
      { key: "fact1Label", label: "Fact 1 label" },
      { key: "fact1Value", label: "Fact 1 value" },
      { key: "fact2Label", label: "Fact 2 label" },
      { key: "fact2Value", label: "Fact 2 value" },
      { key: "fact3Label", label: "Fact 3 label" },
      { key: "fact3Value", label: "Fact 3 value" },
      { key: "fact4Label", label: "Fact 4 label" },
      { key: "fact4Value", label: "Fact 4 value" },
    ],
  },
];

type EventsCopyField = {
  key: WebsiteEventsCopyKey;
  label: string;
  hint?: string;
  multiline?: boolean;
};

const eventsCopyGroups: {
  title: string;
  description: string;
  fields: EventsCopyField[];
}[] = [
  {
    title: "Section heading",
    description: "Introductory copy shown above the events calendar.",
    fields: [
      { key: "eyebrow", label: "Eyebrow" },
      { key: "title", label: "Section title" },
      { key: "description", label: "Section description", multiline: true },
    ],
  },
  {
    title: "Calendar",
    description: "Labels and prompts inside the event calendar card.",
    fields: [
      { key: "calendarLabel", label: "Calendar label" },
      { key: "selectedDatePrefix", label: "Selected date prefix" },
      {
        key: "chooseDatePrompt",
        label: "Date selection prompt",
        multiline: true,
      },
      { key: "eventDayLabel", label: "Event day legend" },
      { key: "clearFilterLabel", label: "Clear date filter label" },
    ],
  },
  {
    title: "Event list and cards",
    description:
      "Headings, empty states and card actions. Use {date}, {title} and {site} placeholders where noted.",
    fields: [
      { key: "upcomingHeading", label: "Upcoming events heading" },
      { key: "filterLabel", label: "Date range filter label" },
      { key: "filter7DaysLabel", label: "7-day filter label" },
      { key: "filter1MonthLabel", label: "1-month filter label" },
      { key: "filter3MonthsLabel", label: "3-month filter label" },
      {
        key: "noEventsInRangeHeading",
        label: "No events in range heading",
      },
      {
        key: "noEventsInRangeDescription",
        label: "No events in range description",
        multiline: true,
      },
      {
        key: "selectedDateHeading",
        label: "Selected date heading",
        hint: "Use {date} for the selected date.",
      },
      { key: "noEventsForDateHeading", label: "No event on date heading" },
      {
        key: "noEventsForDateDescription",
        label: "No event on date description",
        multiline: true,
      },
      { key: "emptyHeading", label: "Empty calendar heading" },
      {
        key: "emptyDescription",
        label: "Empty calendar description",
        multiline: true,
      },
      { key: "eventSingular", label: "Event count (singular)" },
      { key: "eventPlural", label: "Event count (plural)" },
      { key: "whatsappLabel", label: "WhatsApp action label" },
      { key: "enquireLabel", label: "Enquire action label" },
      {
        key: "enquiryNotesTemplate",
        label: "Enquiry prefill notes",
        hint: "Use {title} and {date}.",
        multiline: true,
      },
      {
        key: "eventWhatsappMessage",
        label: "WhatsApp event message",
        hint: "Use {site}, {title} and {date}.",
        multiline: true,
      },
    ],
  },
  {
    title: "Event enquiry form",
    description: "Labels, placeholders and buttons in the event enquiry form.",
    fields: [
      { key: "enquiryEyebrow", label: "Enquiry eyebrow" },
      { key: "enquiryTitle", label: "Enquiry title" },
      {
        key: "enquiryDescription",
        label: "Enquiry description",
        multiline: true,
      },
      { key: "eventTypeLabel", label: "Event type label" },
      { key: "preferredDateLabel", label: "Preferred date label" },
      { key: "guestsLabel", label: "Guests label" },
      { key: "guestsPlaceholder", label: "Guests placeholder" },
      { key: "organisationLabel", label: "Organisation label" },
      { key: "organisationPlaceholder", label: "Organisation placeholder" },
      { key: "nameLabel", label: "Name label" },
      { key: "namePlaceholder", label: "Name placeholder" },
      { key: "phoneLabel", label: "Phone label" },
      { key: "phonePlaceholder", label: "Phone placeholder" },
      { key: "emailLabel", label: "Email label" },
      { key: "emailPlaceholder", label: "Email placeholder" },
      { key: "notesLabel", label: "Notes label" },
      { key: "notesPlaceholder", label: "Notes placeholder", multiline: true },
      { key: "submitLabel", label: "Submit button label" },
      { key: "submittingLabel", label: "Submitting button label" },
      { key: "formValidationError", label: "Validation error message" },
    ],
  },
  {
    title: "Enquiry success and messages",
    description:
      "Confirmation screen, toast messages and WhatsApp handoff copy. Use {name}, {eventType}, {reference}, {date}, {guests} and {site} as placeholders.",
    fields: [
      { key: "successTitle", label: "Success title" },
      {
        key: "successDescription",
        label: "Success description",
        hint: "Use {name} and {eventType}.",
        multiline: true,
      },
      { key: "referenceLabel", label: "Reference label" },
      { key: "eventLabel", label: "Event label" },
      { key: "dateLabel", label: "Date label" },
      { key: "guestsSummaryLabel", label: "Guests summary label" },
      { key: "continueWhatsAppLabel", label: "Continue on WhatsApp label" },
      { key: "planAnotherLabel", label: "Plan another event label" },
      { key: "toastSuccessTitle", label: "Success toast title" },
      {
        key: "toastSuccessDescription",
        label: "Success toast description",
        multiline: true,
      },
      {
        key: "toastSuccessReference",
        label: "Success toast with reference",
        hint: "Use {reference}.",
        multiline: true,
      },
      { key: "toastErrorTitle", label: "Error toast title" },
      { key: "errorFallback", label: "Generic error message" },
      {
        key: "whatsappMessage",
        label: "WhatsApp success message",
        hint: "Use {site}, {reference}, {eventType}, {date}, {guests} and {name}.",
        multiline: true,
      },
    ],
  },
];

const notificationFields = [
  {
    key: "newBooking",
    id: "new-booking",
    label: "New booking enquiries",
    description: "Email the team when a guest submits a new booking request.",
    defaultValue: true,
  },
  {
    key: "pendingReminder",
    id: "pending-reminder",
    label: "Pending enquiry reminders",
    description: "Send a daily summary of enquiries that still need a response.",
    defaultValue: true,
  },
  {
    key: "weeklySummary",
    id: "weekly-summary",
    label: "Weekly workspace summary",
    description: "A Monday morning digest of bookings, content and team activity.",
    defaultValue: false,
  },
  {
    key: "productUpdates",
    id: "product-updates",
    label: "Product updates",
    description: "Occasional notes about new admin workspace features.",
    defaultValue: false,
  },
] as const;

type NotificationKey = (typeof notificationFields)[number]["key"];

type ClientProfile = {
  displayName: string;
  shortName: string;
  description: string;
  email: string;
  phone: string;
  address: string;
};

type ThemeColours = {
  primary: string;
  secondary: string;
  background: string;
};

const HEX_COLOUR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function themeFromRaw(
  raw: Record<string, unknown>,
  fallback: ThemeColours,
): ThemeColours {
  const theme = asRecord(raw.theme);
  return {
    primary: asString(theme.primary, fallback.primary),
    secondary: asString(theme.secondary, fallback.secondary),
    background: asString(theme.background, fallback.background),
  };
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function profileFromRaw(
  raw: Record<string, unknown>,
  fallbackProfile: ClientProfile,
): ClientProfile {
  return {
    displayName: asString(raw.displayName, fallbackProfile.displayName),
    shortName: asString(raw.shortName, fallbackProfile.shortName),
    description: asString(raw.description, fallbackProfile.description),
    email: asString(raw.email, fallbackProfile.email),
    phone: asString(raw.phone, fallbackProfile.phone),
    address: asString(raw.address, fallbackProfile.address),
  };
}

function introCopyFromRaw(
  raw: Record<string, unknown>,
  fallback: WebsiteIntroCopy,
): WebsiteIntroCopy {
  const sections = asRecord(raw.sections);
  const intro = asRecord(sections.intro);
  return Object.fromEntries(
    websiteIntroCopyKeys.map((key) => [
      key,
      asString(intro[key], fallback[key]),
    ]),
  ) as WebsiteIntroCopy;
}

function eventsCopyFromRaw(
  raw: Record<string, unknown>,
  fallback: WebsiteEventsCopy,
): WebsiteEventsCopy {
  const sections = asRecord(raw.sections);
  const events = asRecord(sections.events);
  return Object.fromEntries(
    websiteEventsCopyKeys.map((key) => [
      key,
      asString(events[key], fallback[key]),
    ]),
  ) as WebsiteEventsCopy;
}

const defaultNotifications = Object.fromEntries(
  notificationFields.map((field) => [field.key, field.defaultValue]),
) as Record<NotificationKey, boolean>;

export function AdminSettingsView({ currentUser }: { currentUser: AuthUser }) {
  const canManage = hasPermission(currentUser, "settings.manage");
  const website = useWebsiteConfig();
  const refreshWebsiteConfig = useRefreshWebsiteConfig();
  const fallbackProfile = useMemo<ClientProfile>(
    () => ({
      displayName: website.name,
      shortName: website.shortName,
      description: website.description,
      email: website.contact.email,
      phone: website.contact.phone,
      address: website.contact.address,
    }),
    [website],
  );
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profileRaw, setProfileRaw] = useState<Record<string, unknown>>({});
  const [profile, setProfile] = useState<ClientProfile>(() => fallbackProfile);
  const [theme, setTheme] = useState<ThemeColours>(() => ({
    primary: website.theme.primary,
    secondary: website.theme.secondary,
    background: website.theme.background,
  }));
  const fallbackEventsCopy = website.sections.events;
  const fallbackIntroCopy = website.sections.intro;
  const [introCopy, setIntroCopy] = useState<WebsiteIntroCopy>(
    () => website.sections.intro,
  );
  const [logo, setLogo] = useState<string>(website.assets.logo);
  const [logoMark, setLogoMark] = useState<string>(website.assets.logoMark);
  const [eventsCopy, setEventsCopy] = useState<WebsiteEventsCopy>(
    () => website.sections.events,
  );
  const [notifications, setNotifications] = useState<
    Record<NotificationKey, boolean>
  >(defaultNotifications);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [savingIntroCopy, setSavingIntroCopy] = useState(false);
  const [savingEventsCopy, setSavingEventsCopy] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);

  async function loadSettings() {
    try {
      const data = await adminFetch<SettingsResponse>("settings");
      const raw = asRecord(data.clientProfile);
      const assets = asRecord(raw.assets);
      setProfileRaw(raw);
      setProfile(profileFromRaw(raw, fallbackProfile));
      setTheme(themeFromRaw(raw, website.theme));
      setLogo(asString(assets.logo, website.assets.logo));
      setLogoMark(asString(assets.logoMark, website.assets.logoMark));
      setIntroCopy(introCopyFromRaw(raw, fallbackIntroCopy));
      setEventsCopy(eventsCopyFromRaw(raw, fallbackEventsCopy));
      const savedNotifications = asRecord(data.notifications);
      setNotifications({
        newBooking:
          typeof savedNotifications.newBooking === "boolean"
            ? savedNotifications.newBooking
            : defaultNotifications.newBooking,
        pendingReminder:
          typeof savedNotifications.pendingReminder === "boolean"
            ? savedNotifications.pendingReminder
            : defaultNotifications.pendingReminder,
        weeklySummary:
          typeof savedNotifications.weeklySummary === "boolean"
            ? savedNotifications.weeklySummary
            : defaultNotifications.weeklySummary,
        productUpdates:
          typeof savedNotifications.productUpdates === "boolean"
            ? savedNotifications.productUpdates
            : defaultNotifications.productUpdates,
      });
    } catch (error) {
      const message = getAdminErrorMessage(error, "Could not load settings.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    adminFetch<SettingsResponse>("settings")
      .then((data) => {
        if (!active) return;
        const raw = asRecord(data.clientProfile);
        const assets = asRecord(raw.assets);
        setProfileRaw(raw);
        setProfile(profileFromRaw(raw, fallbackProfile));
        setTheme(themeFromRaw(raw, website.theme));
        setLogo(asString(assets.logo, website.assets.logo));
        setLogoMark(asString(assets.logoMark, website.assets.logoMark));
        setIntroCopy(introCopyFromRaw(raw, fallbackIntroCopy));
        setEventsCopy(eventsCopyFromRaw(raw, fallbackEventsCopy));
        const savedNotifications = asRecord(data.notifications);
        setNotifications({
          newBooking:
            typeof savedNotifications.newBooking === "boolean"
              ? savedNotifications.newBooking
              : defaultNotifications.newBooking,
          pendingReminder:
            typeof savedNotifications.pendingReminder === "boolean"
              ? savedNotifications.pendingReminder
              : defaultNotifications.pendingReminder,
          weeklySummary:
            typeof savedNotifications.weeklySummary === "boolean"
              ? savedNotifications.weeklySummary
              : defaultNotifications.weeklySummary,
          productUpdates:
            typeof savedNotifications.productUpdates === "boolean"
              ? savedNotifications.productUpdates
              : defaultNotifications.productUpdates,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getAdminErrorMessage(error, "Could not load settings.");
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    fallbackEventsCopy,
    fallbackIntroCopy,
    fallbackProfile,
    website.assets.logo,
    website.assets.logoMark,
    website.theme,
  ]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile.displayName.trim() || !profile.email.trim()) {
      toast.error("Display name and email are required.");
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await adminFetch<SettingsResponse>("settings", {
        method: "PUT",
        body: JSON.stringify({
          clientProfile: {
            ...profileRaw,
            displayName: profile.displayName.trim(),
            shortName: profile.shortName.trim(),
            description: profile.description.trim(),
            email: profile.email.trim(),
            phone: profile.phone.trim(),
            address: profile.address.trim(),
          },
        }),
      });
      const raw = asRecord(updated.clientProfile);
      setProfileRaw(raw);
      setProfile(profileFromRaw(raw, profile));
      void refreshWebsiteConfig();
      toast.success("Client profile saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save the client profile."),
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveBranding() {
    setSavingBranding(true);
    try {
      const existingAssets = asRecord(profileRaw.assets);
      const updated = await adminFetch<SettingsResponse>("settings", {
        method: "PUT",
        body: JSON.stringify({
          clientProfile: {
            ...profileRaw,
            assets: {
              ...existingAssets,
              logo,
              logoMark,
            },
          },
        }),
      });
      const raw = asRecord(updated.clientProfile);
      setProfileRaw(raw);
      void refreshWebsiteConfig();
      toast.success("Branding assets saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save the branding assets."),
      );
    } finally {
      setSavingBranding(false);
    }
  }

  async function saveTheme() {
    const nextTheme: ThemeColours = {
      primary: theme.primary.trim(),
      secondary: theme.secondary.trim(),
      background: theme.background.trim(),
    };
    if (
      !HEX_COLOUR_PATTERN.test(nextTheme.primary) ||
      !HEX_COLOUR_PATTERN.test(nextTheme.secondary) ||
      !HEX_COLOUR_PATTERN.test(nextTheme.background)
    ) {
      toast.error("Enter colours as 3 or 6 digit hex values, such as #275d08.");
      return;
    }

    setSavingTheme(true);
    try {
      const updated = await adminFetch<SettingsResponse>("settings", {
        method: "PUT",
        body: JSON.stringify({
          clientProfile: {
            ...profileRaw,
            theme: {
              ...asRecord(profileRaw.theme),
              ...nextTheme,
            },
          },
        }),
      });
      const raw = asRecord(updated.clientProfile);
      setProfileRaw(raw);
      setTheme(themeFromRaw(raw, nextTheme));
      await refreshWebsiteConfig();
      toast.success("Theme colours saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save the theme colours."),
      );
    } finally {
      setSavingTheme(false);
    }
  }

  async function saveIntroCopy() {
    setSavingIntroCopy(true);
    try {
      const existingSections = asRecord(profileRaw.sections);
      const trimmedIntroCopy = Object.fromEntries(
        websiteIntroCopyKeys.map((key) => [key, introCopy[key].trim()]),
      );
      const updated = await adminFetch<SettingsResponse>("settings", {
        method: "PUT",
        body: JSON.stringify({
          clientProfile: {
            ...profileRaw,
            sections: {
              ...existingSections,
              intro: trimmedIntroCopy,
            },
          },
        }),
      });
      const raw = asRecord(updated.clientProfile);
      setProfileRaw(raw);
      setIntroCopy(introCopyFromRaw(raw, fallbackIntroCopy));
      await refreshWebsiteConfig();
      toast.success("Intro section text saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save the intro section text."),
      );
    } finally {
      setSavingIntroCopy(false);
    }
  }

  async function saveEventsCopy() {
    setSavingEventsCopy(true);
    try {
      const existingSections = asRecord(profileRaw.sections);
      const trimmedEventsCopy = Object.fromEntries(
        websiteEventsCopyKeys.map((key) => [key, eventsCopy[key].trim()]),
      );
      const updated = await adminFetch<SettingsResponse>("settings", {
        method: "PUT",
        body: JSON.stringify({
          clientProfile: {
            ...profileRaw,
            sections: {
              ...existingSections,
              events: trimmedEventsCopy,
            },
          },
        }),
      });
      const raw = asRecord(updated.clientProfile);
      setProfileRaw(raw);
      setEventsCopy(eventsCopyFromRaw(raw, fallbackEventsCopy));
      void refreshWebsiteConfig();
      toast.success("Events section text saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save the events section text."),
      );
    } finally {
      setSavingEventsCopy(false);
    }
  }

  async function saveNotifications() {
    setSavingNotifications(true);
    try {
      const updated = await adminFetch<SettingsResponse>(
        "settings/notifications",
        {
          method: "PATCH",
          body: JSON.stringify(notifications),
        },
      );
      const saved = asRecord(updated.notifications);
      setNotifications((current) => ({
        newBooking:
          typeof saved.newBooking === "boolean"
            ? saved.newBooking
            : current.newBooking,
        pendingReminder:
          typeof saved.pendingReminder === "boolean"
            ? saved.pendingReminder
            : current.pendingReminder,
        weeklySummary:
          typeof saved.weeklySummary === "boolean"
            ? saved.weeklySummary
            : current.weeklySummary,
        productUpdates:
          typeof saved.productUpdates === "boolean"
            ? saved.productUpdates
            : current.productUpdates,
      }));
      toast.success("Notification settings saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save notification settings."),
      );
    } finally {
      setSavingNotifications(false);
    }
  }

  function toggleNotification(key: NotificationKey, checked: boolean) {
    setNotifications((current) => ({ ...current, [key]: checked }));
  }

  return (
    <div className="space-y-5">
      <AdminTabs
        tabs={[
          { id: "general", label: "General" },
          { id: "branding", label: "Branding" },
          { id: "intro", label: "Intro section" },
          { id: "events", label: "Events" },
          { id: "notifications", label: "Notifications" },
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Settings sections"
      />

      {!canManage ? (
        <div className="rounded-xs border border-secondary/30 bg-secondary/10 px-4 py-3">
          <p className="type-body-sm text-on-surface">
            You can view workspace settings. Saving changes requires the
            settings.manage permission.
          </p>
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
          <span className="type-body-sm">Loading settings…</span>
        </div>
      ) : loadError ? (
        <Card variant="outlined" padding="md" className="text-center">
          <p className="type-title-md text-on-surface">
            Could not load settings
          </p>
          <p className="type-body-sm mt-1 text-on-surface-variant">
            {loadError}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              void loadSettings();
            }}
          >
            Try again
          </Button>
        </Card>
      ) : (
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
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={savingProfile || !canManage}
                  >
                    {savingProfile ? "Saving…" : "Save profile"}
                  </Button>
                </div>
              </form>
            </AdminSectionCard>
          ) : null}

          {activeTab === "branding" ? (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <AdminSectionCard
                  title="Logo assets"
                  description="Used across the admin workspace and client site."
                  action={
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={savingBranding || !canManage}
                      onClick={() => void saveBranding()}
                    >
                      {savingBranding ? "Saving…" : "Save branding"}
                    </Button>
                  }
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <AdminImageUpload
                      folder="branding"
                      disabled={!canManage}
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
                      disabled={!canManage}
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
                  action={
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={savingTheme || !canManage}
                      onClick={() => void saveTheme()}
                    >
                      {savingTheme ? "Saving…" : "Save theme"}
                    </Button>
                  }
                >
                  <div className="space-y-4">
                    {(
                      [
                        ["Primary", "primary"],
                        ["Secondary", "secondary"],
                        ["Background", "background"],
                      ] as const
                    ).map(([label, key]) => {
                      const color = theme[key];
                      const pickerValue = HEX_COLOUR_PATTERN.test(color)
                        ? color.length === 4
                          ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
                          : color
                        : "#000000";
                      return (
                        <div
                          key={key}
                          className="rounded-xs border border-outline-variant/60 bg-surface-low px-4 py-3"
                        >
                          <div className="flex items-end gap-3">
                            <label
                              className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-xs border border-outline-variant/80"
                              style={{ backgroundColor: color }}
                              title={`Choose ${label.toLowerCase()} colour`}
                            >
                              <input
                                type="color"
                                aria-label={`${label} colour picker`}
                                value={pickerValue}
                                disabled={!canManage}
                                onChange={(event) =>
                                  setTheme((current) => ({
                                    ...current,
                                    [key]: event.target.value,
                                  }))
                                }
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                              />
                            </label>
                            <InputField
                              label={label}
                              name={`theme-${key}`}
                              value={color}
                              disabled={!canManage}
                              spellCheck={false}
                              placeholder="#275d08"
                              onChange={(event) =>
                                setTheme((current) => ({
                                  ...current,
                                  [key]: event.target.value,
                                }))
                              }
                              className="flex-1"
                              inputClassName="font-mono uppercase"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="type-body-sm mt-4 text-on-surface-variant">
                    Changes apply to the admin workspace and public site
                    immediately after saving. Defaults live in{" "}
                    <code className="font-mono text-xs text-on-surface">
                      config/website.ts
                    </code>
                    .
                  </p>
                </AdminSectionCard>
              </div>
            </div>
          ) : null}

          {activeTab === "intro" ? (
            <div className="space-y-6">
              <AdminSectionCard
                title="Intro section text"
                description='Edit the public copy for the "Welcome to the hills" section shown on the home page and the about page. Defaults live in config/website.ts.'
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={savingIntroCopy || !canManage}
                    onClick={() => void saveIntroCopy()}
                  >
                    {savingIntroCopy ? "Saving…" : "Save intro text"}
                  </Button>
                }
              >
                <p className="type-body-sm text-on-surface-variant">
                  Empty fields fall back to the default copy in{" "}
                  <code className="font-mono text-xs text-on-surface">
                    config/website.ts
                  </code>
                  . Keep any placeholders shown in the field hints.
                </p>
              </AdminSectionCard>

              {introCopyGroups.map((group) => (
                <AdminSectionCard
                  key={group.title}
                  title={group.title}
                  description={group.description}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    {group.fields.map((field) => {
                      const value = introCopy[field.key];
                      const updateValue = (nextValue: string) =>
                        setIntroCopy((current) => ({
                          ...current,
                          [field.key]: nextValue,
                        }));

                      return field.multiline ? (
                        <TextareaField
                          key={field.key}
                          label={field.label}
                          name={`intro-${field.key}`}
                          hint={field.hint}
                          rows={4}
                          value={value}
                          onChange={(event) => updateValue(event.target.value)}
                          className="sm:col-span-2"
                        />
                      ) : (
                        <InputField
                          key={field.key}
                          label={field.label}
                          name={`intro-${field.key}`}
                          hint={field.hint}
                          value={value}
                          onChange={(event) => updateValue(event.target.value)}
                          className={field.hint ? "sm:col-span-2" : undefined}
                        />
                      );
                    })}
                  </div>
                </AdminSectionCard>
              ))}
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  disabled={savingIntroCopy || !canManage}
                  onClick={() => void saveIntroCopy()}
                >
                  {savingIntroCopy ? "Saving…" : "Save intro text"}
                </Button>
              </div>
            </div>
          ) : null}

          {activeTab === "events" ? (
            <div className="space-y-6">
              <AdminSectionCard
                title="Events section text"
                description="Edit all public copy for the events calendar and enquiry form. Defaults live in config/website.ts."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={savingEventsCopy || !canManage}
                    onClick={() => void saveEventsCopy()}
                  >
                    {savingEventsCopy ? "Saving…" : "Save events text"}
                  </Button>
                }
              >
                <p className="type-body-sm text-on-surface-variant">
                  Empty fields fall back to the default copy in{" "}
                  <code className="font-mono text-xs text-on-surface">
                    config/website.ts
                  </code>
                  . Keep any placeholders shown in the field hints.
                </p>
              </AdminSectionCard>

              {eventsCopyGroups.map((group) => (
                <AdminSectionCard
                  key={group.title}
                  title={group.title}
                  description={group.description}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    {group.fields.map((field) => {
                      const value = eventsCopy[field.key];
                      const updateValue = (
                        nextValue: string,
                      ) =>
                        setEventsCopy((current) => ({
                          ...current,
                          [field.key]: nextValue,
                        }));

                      return field.multiline ? (
                        <TextareaField
                          key={field.key}
                          label={field.label}
                          name={`events-${field.key}`}
                          hint={field.hint}
                          rows={3}
                          value={value}
                          onChange={(event) => updateValue(event.target.value)}
                          className="sm:col-span-2"
                        />
                      ) : (
                        <InputField
                          key={field.key}
                          label={field.label}
                          name={`events-${field.key}`}
                          hint={field.hint}
                          value={value}
                          onChange={(event) => updateValue(event.target.value)}
                          className={
                            field.hint ? "sm:col-span-2" : undefined
                          }
                        />
                      );
                    })}
                  </div>
                </AdminSectionCard>
              ))}
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  disabled={savingEventsCopy || !canManage}
                  onClick={() => void saveEventsCopy()}
                >
                  {savingEventsCopy ? "Saving…" : "Save events text"}
                </Button>
              </div>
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
                  disabled={savingNotifications || !canManage}
                  onClick={() => void saveNotifications()}
                >
                  {savingNotifications ? "Saving…" : "Save changes"}
                </Button>
              }
              bodyClassName="p-0"
            >
              <ul className="divide-y divide-outline-variant/40">
                {notificationFields.map((item) => (
                  <li key={item.id} className="px-5 py-4 md:px-6">
                    <AdminToggle
                      checked={notifications[item.key]}
                      disabled={!canManage}
                      onChange={(checked) =>
                        toggleNotification(item.key, checked)
                      }
                      label={item.label}
                      description={item.description}
                    />
                  </li>
                ))}
              </ul>
            </AdminSectionCard>
          ) : null}
        </div>
      )}

      <Card
        variant="outlined"
        padding="md"
        className="flex flex-wrap items-center justify-between gap-4 bg-surface-low"
      >
        <div>
          <p className="type-label-md text-on-surface">Active client</p>
          <p className="type-body-sm mt-0.5 text-on-surface-variant">
            {website.name} · ID{" "}
            <code className="font-mono text-xs">{website.id}</code>
          </p>
        </div>
        <p className="type-body-sm max-w-md text-on-surface-variant">
          Website defaults live in{" "}
          <code className="font-mono text-xs text-on-surface">
            config/website.ts
          </code>{" "}
          and are overridden by the backend site profile.
        </p>
      </Card>
    </div>
  );
}
