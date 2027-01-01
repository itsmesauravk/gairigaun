"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "@/components/ui/AppImage";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  useRefreshWebsiteConfig,
  useWebsiteConfig,
} from "@/components/site/WebsiteConfigProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { TextareaField } from "@/components/ui/TextareaField";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type {
  GalleryCategoryRecord,
  GalleryRecord,
  JournalRecord,
  ReviewRecord,
  SettingsResponse,
  SiteEventRecord,
  SubscriberRecord,
} from "@/lib/admin/types";
import { sectionDescriptions } from "@/lib/admin/sample-data";
import { defaultWebsiteConfig } from "@/config/website";
import { formatIsoDate } from "@/lib/format";
import {
  websiteFeatureKeys,
  type WebsiteFeatures,
} from "@/lib/site-config/types";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminEmptyState } from "./AdminEmptyState";
import { AdminIcon } from "./AdminIcon";
import { AdminImageUpload } from "./AdminImageUpload";
import { AdminSearchField } from "./AdminSearchField";
import { AdminSectionCard } from "./AdminSectionCard";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";
import { AdminToggle } from "./AdminToggle";

type TabId =
  | "sections"
  | "events"
  | "gallery"
  | "journal"
  | "reviews"
  | "newsletter";

type EventDraft = {
  id?: string;
  date: string;
  title: string;
  time: string;
  category: string;
  description: string;
  price: string;
  image: string;
  enquiryType: string;
  status: "published" | "draft";
};

type JournalDraft = {
  id?: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  body: string;
  status: "published" | "draft";
};

type ReviewDraft = {
  name: string;
  location: string;
  stay: string;
  rating: number;
  quote: string;
};

const emptyEventDraft: EventDraft = {
  date: "",
  title: "",
  time: "",
  category: "",
  description: "",
  price: "",
  image: "",
  enquiryType: "Celebration",
  status: "published",
};

const emptyJournalDraft: JournalDraft = {
  title: "",
  excerpt: "",
  category: "",
  date: new Date().toISOString().slice(0, 10),
  readTime: "4 min read",
  image: "",
  body: "",
  status: "draft",
};

const emptyReviewDraft: ReviewDraft = {
  name: "",
  location: "",
  stay: "",
  rating: 5,
  quote: "",
};

const defaultGalleryCategories: GalleryCategoryRecord[] = [
  { id: "stay", name: "Stay" },
  { id: "nature", name: "Nature" },
  { id: "events", name: "Events" },
  { id: "video", name: "Video" },
];

const reviewStatusTone = {
  pending: "secondary",
  approved: "primary",
  rejected: "danger",
} as const;

function gallerySortTime(item: GalleryRecord): number {
  if (!item.createdAt) return 0;
  const parsed = Date.parse(item.createdAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sortGalleryItems(items: GalleryRecord[]): GalleryRecord[] {
  return [...items].sort((left, right) => {
    const pinnedDelta =
      Number(Boolean(right.pinned)) - Number(Boolean(left.pinned));
    if (pinnedDelta !== 0) return pinnedDelta;
    const timeDelta = gallerySortTime(right) - gallerySortTime(left);
    if (timeDelta !== 0) return timeDelta;
    const orderDelta = (left.sortOrder ?? 0) - (right.sortOrder ?? 0);
    if (orderDelta !== 0) return orderDelta;
    return left.id.localeCompare(right.id);
  });
}

function featureEntries(
  profile: Record<string, unknown>,
  fallbackFeatures: WebsiteFeatures,
): [string, boolean][] {
  const rawFeatures = profile.features;
  const features =
    rawFeatures && typeof rawFeatures === "object" && !Array.isArray(rawFeatures)
      ? (rawFeatures as Record<string, unknown>)
      : {};
  return websiteFeatureKeys.map((key) => [
    key,
    typeof features[key] === "boolean"
      ? (features[key] as boolean)
      : fallbackFeatures[key],
  ]);
}

export function AdminContentView({ currentUser }: { currentUser: AuthUser }) {
  const website = useWebsiteConfig();
  const refreshWebsiteConfig = useRefreshWebsiteConfig();

  const canViewSections = hasPermission(currentUser, "settings.view");
  const canManageSections = hasPermission(currentUser, "settings.manage");

  const canViewEvents = hasPermission(currentUser, "content.events.view");
  const canCreateEvent = hasPermission(currentUser, "content.events.create");
  const canUpdateEvent = hasPermission(currentUser, "content.events.update");
  const canDeleteEvent = hasPermission(currentUser, "content.events.delete");

  const canViewGallery = hasPermission(currentUser, "content.gallery.view");
  const canCreateGallery = hasPermission(currentUser, "content.gallery.create");
  const canUpdateGallery = hasPermission(currentUser, "content.gallery.update");
  const canDeleteGallery = hasPermission(currentUser, "content.gallery.delete");

  const canViewJournal = hasPermission(currentUser, "content.journal.view");
  const canCreateJournal = hasPermission(currentUser, "content.journal.create");
  const canUpdateJournal = hasPermission(currentUser, "content.journal.update");
  const canDeleteJournal = hasPermission(currentUser, "content.journal.delete");

  const canViewReviews = hasPermission(currentUser, "content.reviews.view");
  const canCreateReview = hasPermission(currentUser, "content.reviews.create");
  const canUpdateReview = hasPermission(currentUser, "content.reviews.update");
  const canDeleteReview = hasPermission(currentUser, "content.reviews.delete");

  const canViewNewsletter = hasPermission(
    currentUser,
    "content.newsletter.view",
  );
  const canManageNewsletter = hasPermission(
    currentUser,
    "content.newsletter.manage",
  );

  const availableTabs: { id: TabId; label: string }[] = [];
  if (canViewSections) availableTabs.push({ id: "sections", label: "Page sections" });
  if (canViewEvents) availableTabs.push({ id: "events", label: "Events" });
  if (canViewGallery) availableTabs.push({ id: "gallery", label: "Gallery" });
  if (canViewJournal) availableTabs.push({ id: "journal", label: "Journal" });
  if (canViewReviews) availableTabs.push({ id: "reviews", label: "Reviews" });
  if (canViewNewsletter) availableTabs.push({ id: "newsletter", label: "Newsletter" });

  const [activeTab, setActiveTab] = useState<TabId>(
    () => availableTabs[0]?.id ?? "sections",
  );
  const [loading, setLoading] = useState(true);

  const [sections, setSections] = useState<[string, boolean][]>(() =>
    featureEntries({}, defaultWebsiteConfig.features),
  );
  const [savingSections, setSavingSections] = useState(false);

  const [events, setEvents] = useState<SiteEventRecord[]>([]);
  const [gallery, setGallery] = useState<GalleryRecord[]>([]);
  const [journal, setJournal] = useState<JournalRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);

  const [galleryCategories, setGalleryCategories] =
    useState<GalleryCategoryRecord[]>(defaultGalleryCategories);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [categoryBusyId, setCategoryBusyId] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [editingCategoryName, setEditingCategoryName] = useState("");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDraft, setUploadDraft] = useState<{
    image: string;
    caption: string;
    category: GalleryRecord["category"];
  }>({ image: "", caption: "", category: "stay" });
  const [savingGallery, setSavingGallery] = useState(false);

  const [eventOpen, setEventOpen] = useState(false);
  const [eventDraft, setEventDraft] = useState<EventDraft>(emptyEventDraft);
  const [savingEvent, setSavingEvent] = useState(false);

  const [journalOpen, setJournalOpen] = useState(false);
  const [journalDraft, setJournalDraft] =
    useState<JournalDraft>(emptyJournalDraft);
  const [savingJournal, setSavingJournal] = useState(false);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewDraft, setReviewDraft] = useState<ReviewDraft>(emptyReviewDraft);
  const [savingReview, setSavingReview] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [subscriberQuery, setSubscriberQuery] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      canViewSections
        ? adminFetch<SettingsResponse>("settings")
        : Promise.resolve(null),
      canViewEvents
        ? adminFetch<{ events: SiteEventRecord[] }>("events")
        : Promise.resolve(null),
      canViewGallery
        ? adminFetch<{ items: GalleryRecord[] }>("gallery")
        : Promise.resolve(null),
      canViewGallery
        ? adminFetch<{ categories: GalleryCategoryRecord[] }>(
            "gallery-categories",
          )
        : Promise.resolve(null),
      canViewJournal
        ? adminFetch<{ posts: JournalRecord[] }>("journal")
        : Promise.resolve(null),
      canViewReviews
        ? adminFetch<{ reviews: ReviewRecord[] }>("reviews?limit=200")
        : Promise.resolve(null),
      canViewNewsletter
        ? adminFetch<{ subscribers: SubscriberRecord[] }>(
            "newsletter?limit=200",
          )
        : Promise.resolve(null),
    ]).then((results) => {
      if (!active) return;
      const [
        settingsRes,
        eventsRes,
        galleryRes,
        categoriesRes,
        journalRes,
        reviewsRes,
        subsRes,
      ] = results;

      if (settingsRes.status === "fulfilled" && settingsRes.value) {
        setSections(
          featureEntries(
            settingsRes.value.clientProfile,
            defaultWebsiteConfig.features,
          ),
        );
      } else if (settingsRes.status === "rejected") {
        toast.error(
          getAdminErrorMessage(settingsRes.reason, "Could not load sections."),
        );
      }
      if (eventsRes.status === "fulfilled" && eventsRes.value) {
        setEvents(eventsRes.value.events);
      }
      if (galleryRes.status === "fulfilled" && galleryRes.value) {
        setGallery(sortGalleryItems(galleryRes.value.items));
      }
      if (categoriesRes.status === "fulfilled" && categoriesRes.value) {
        const nextCategories = categoriesRes.value.categories;
        if (Array.isArray(nextCategories) && nextCategories.length > 0) {
          setGalleryCategories(nextCategories);
        }
      }
      if (journalRes.status === "fulfilled" && journalRes.value) {
        setJournal(journalRes.value.posts);
      }
      if (reviewsRes.status === "fulfilled" && reviewsRes.value) {
        setReviews(reviewsRes.value.reviews);
      }
      if (subsRes.status === "fulfilled" && subsRes.value) {
        setSubscribers(subsRes.value.subscribers);
      }

      const failed = results.find((result) => result.status === "rejected");
      if (failed && failed.status === "rejected") {
        toast.error(
          getAdminErrorMessage(
            failed.reason,
            "Some content could not be loaded.",
          ),
        );
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [
    canViewSections,
    canViewEvents,
    canViewGallery,
    canViewJournal,
    canViewReviews,
    canViewNewsletter,
  ]);

  const enabledCount = useMemo(
    () => sections.filter(([, enabled]) => enabled).length,
    [sections],
  );

  const filteredSubscribers = useMemo(() => {
    const normalized = subscriberQuery.trim().toLowerCase();
    if (!normalized) return subscribers;
    return subscribers.filter((subscriber) =>
      subscriber.email.toLowerCase().includes(normalized),
    );
  }, [subscribers, subscriberQuery]);

  function toggleSection(key: string, enabled: boolean) {
    setSections((items) =>
      items.map(([name, value]) =>
        name === key ? [name, enabled] : [name, value],
      ),
    );
  }

  async function saveSections() {
    setSavingSections(true);
    try {
      const updated = await adminFetch<SettingsResponse>(
        "settings/page-sections",
        {
          method: "PUT",
          body: JSON.stringify({ features: Object.fromEntries(sections) }),
        },
      );
      setSections(
        featureEntries(updated.clientProfile, defaultWebsiteConfig.features),
      );
      await refreshWebsiteConfig();
      toast.success("Home page sections saved.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not save section settings."),
      );
    } finally {
      setSavingSections(false);
    }
  }

  function openUpload() {
    setUploadDraft({
      image: "",
      caption: "",
      category: galleryCategories[0]?.id ?? "stay",
    });
    setUploadOpen(true);
  }

  function galleryCategoryName(id: string) {
    return (
      galleryCategories.find((category) => category.id === id)?.name ?? id
    );
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadDraft.image) {
      toast.error("Choose an image to upload.");
      return;
    }
    if (!uploadDraft.caption.trim()) {
      toast.error("Add a short caption for the image.");
      return;
    }
    setSavingGallery(true);
    try {
      const item = await adminFetch<GalleryRecord>("gallery", {
        method: "POST",
        body: JSON.stringify({
          src: uploadDraft.image,
          alt: uploadDraft.caption.trim(),
          caption: uploadDraft.caption.trim(),
          category: uploadDraft.category,
          status: "published",
        }),
      });
      setGallery((items) => sortGalleryItems([item, ...items]));
      setUploadOpen(false);
      toast.success("Image added to the gallery.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not add the gallery item."),
      );
    } finally {
      setSavingGallery(false);
    }
  }

  async function deleteGalleryItem(id: string) {
    if (!window.confirm("Remove this image from the gallery?")) return;
    setBusyId(id);
    try {
      await adminFetch(`gallery/${id}`, { method: "DELETE" });
      setGallery((items) => items.filter((item) => item.id !== id));
      toast.success("Gallery item removed.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not remove the gallery item."),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function setGalleryStatus(
    id: string,
    status: GalleryRecord["status"],
  ) {
    setBusyId(id);
    try {
      const updated = await adminFetch<GalleryRecord>(`gallery/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setGallery((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      toast.success(
        status === "published"
          ? "Gallery item published."
          : "Gallery item moved to draft.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the gallery item status."),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function setGalleryPinned(id: string, pinned: boolean) {
    setBusyId(id);
    try {
      const updated = await adminFetch<GalleryRecord>(`gallery/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ pinned }),
      });
      setGallery((items) =>
        sortGalleryItems(
          items.map((item) => (item.id === id ? updated : item)),
        ),
      );
      toast.success(
        pinned
          ? "Gallery item pinned to the top."
          : "Gallery item unpinned.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(
          error,
          "Could not update the gallery item pin.",
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!name) {
      toast.error("Enter a category name.");
      return;
    }
    setSavingCategory(true);
    try {
      const created = await adminFetch<GalleryCategoryRecord>(
        "gallery-categories",
        {
          method: "POST",
          body: JSON.stringify({ name }),
        },
      );
      setGalleryCategories((items) => [...items, created]);
      setNewCategoryName("");
      toast.success("Gallery category added.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not add the gallery category."),
      );
    } finally {
      setSavingCategory(false);
    }
  }

  function startEditCategory(category: GalleryCategoryRecord) {
    setEditingCategoryId(category.id);
    setEditingCategoryName(category.name);
  }

  function cancelEditCategory() {
    setEditingCategoryId(null);
    setEditingCategoryName("");
  }

  async function saveCategoryName(id: string) {
    const name = editingCategoryName.trim();
    if (!name) {
      toast.error("Category name is required.");
      return;
    }
    setCategoryBusyId(id);
    try {
      const updated = await adminFetch<GalleryCategoryRecord>(
        `gallery-categories/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ name }),
        },
      );
      setGalleryCategories((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      cancelEditCategory();
      toast.success("Gallery category updated.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the gallery category."),
      );
    } finally {
      setCategoryBusyId(null);
    }
  }

  async function deleteCategory(category: GalleryCategoryRecord) {
    const remaining = galleryCategories.filter(
      (item) => item.id !== category.id,
    );
    if (remaining.length === 0) {
      toast.error("At least one gallery category is required.");
      return;
    }
    const fallback = remaining[0];
    const inUse = gallery.filter(
      (item) => item.category === category.id,
    ).length;
    const message =
      inUse > 0
        ? `Delete "${category.name}"? ${inUse} gallery item${
            inUse === 1 ? "" : "s"
          } will move to "${fallback.name}".`
        : `Delete "${category.name}"?`;
    if (!window.confirm(message)) return;

    setCategoryBusyId(category.id);
    try {
      const result = await adminFetch<{
        id: string;
        deleted: boolean;
        reassigned?: number;
        reassignedTo?: string;
      }>(`gallery-categories/${category.id}`, { method: "DELETE" });
      const targetId = result.reassignedTo ?? fallback.id;
      const targetName =
        galleryCategories.find((item) => item.id === targetId)?.name ??
        targetId;

      setGalleryCategories((items) =>
        items.filter((item) => item.id !== category.id),
      );
      if (result.reassigned) {
        setGallery((items) =>
          items.map((item) =>
            item.category === category.id
              ? { ...item, category: targetId }
              : item,
          ),
        );
      }
      setUploadDraft((current) =>
        current.category === category.id
          ? { ...current, category: targetId }
          : current,
      );
      if (editingCategoryId === category.id) {
        cancelEditCategory();
      }
      toast.success(
        result.reassigned
          ? `Category deleted. ${result.reassigned} item${
              result.reassigned === 1 ? "" : "s"
            } moved to ${targetName}.`
          : "Gallery category deleted.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not delete the gallery category."),
      );
    } finally {
      setCategoryBusyId(null);
    }
  }

  function openEventCreate() {
    setEventDraft(emptyEventDraft);
    setEventOpen(true);
  }

  function openEventEdit(event: SiteEventRecord) {
    setEventDraft({
      id: event.id,
      date: event.date,
      title: event.title,
      time: event.time,
      category: event.category,
      description: event.description,
      price: event.price ?? "",
      image: event.image,
      enquiryType: event.enquiryType,
      status: event.status,
    });
    setEventOpen(true);
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !eventDraft.title.trim() ||
      !eventDraft.date ||
      !eventDraft.time.trim() ||
      !eventDraft.category.trim()
    ) {
      toast.error("Title, date, time and category are required.");
      return;
    }
    setSavingEvent(true);
    const payload = {
      date: eventDraft.date,
      title: eventDraft.title.trim(),
      time: eventDraft.time.trim(),
      category: eventDraft.category.trim(),
      description: eventDraft.description.trim(),
      price: eventDraft.price.trim() || undefined,
      image: eventDraft.image.trim(),
      enquiryType: eventDraft.enquiryType.trim() || "General",
      status: eventDraft.status,
    };
    try {
      const saved = eventDraft.id
        ? await adminFetch<SiteEventRecord>(`events/${eventDraft.id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await adminFetch<SiteEventRecord>("events", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      setEvents((items) =>
        eventDraft.id
          ? items.map((item) => (item.id === saved.id ? saved : item))
          : [...items, saved],
      );
      setEventOpen(false);
      toast.success(eventDraft.id ? "Event updated." : "Event created.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not save the event."));
    } finally {
      setSavingEvent(false);
    }
  }

  async function deleteEvent(id: string) {
    if (!window.confirm("Delete this event?")) return;
    setBusyId(id);
    try {
      await adminFetch(`events/${id}`, { method: "DELETE" });
      setEvents((items) => items.filter((item) => item.id !== id));
      toast.success("Event deleted.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not delete the event."));
    } finally {
      setBusyId(null);
    }
  }

  async function setEventStatus(
    id: string,
    status: SiteEventRecord["status"],
  ) {
    setBusyId(id);
    try {
      const updated = await adminFetch<SiteEventRecord>(`events/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setEvents((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      toast.success(
        status === "published"
          ? "Event published."
          : "Event moved to draft.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the event status."),
      );
    } finally {
      setBusyId(null);
    }
  }

  function openJournalCreate() {
    setJournalDraft(emptyJournalDraft);
    setJournalOpen(true);
  }

  function openJournalEdit(post: JournalRecord) {
    setJournalDraft({
      id: post.id,
      title: post.title,
      excerpt: post.excerpt,
      category: post.category,
      date: post.date,
      readTime: post.readTime,
      image: post.image,
      body: post.body.join("\n\n"),
      status: post.status,
    });
    setJournalOpen(true);
  }

  async function saveJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !journalDraft.title.trim() ||
      !journalDraft.excerpt.trim() ||
      !journalDraft.category.trim() ||
      !journalDraft.date
    ) {
      toast.error("Title, excerpt, category and date are required.");
      return;
    }
    setSavingJournal(true);
    const payload = {
      title: journalDraft.title.trim(),
      excerpt: journalDraft.excerpt.trim(),
      category: journalDraft.category.trim(),
      date: journalDraft.date,
      readTime: journalDraft.readTime.trim() || "4 min read",
      image: journalDraft.image.trim(),
      body: journalDraft.body
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean),
      status: journalDraft.status,
    };
    try {
      const saved = journalDraft.id
        ? await adminFetch<JournalRecord>(`journal/${journalDraft.id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await adminFetch<JournalRecord>("journal", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      setJournal((items) =>
        journalDraft.id
          ? items.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...items],
      );
      setJournalOpen(false);
      toast.success(journalDraft.id ? "Story updated." : "Story created.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not save the story."));
    } finally {
      setSavingJournal(false);
    }
  }

  async function deleteJournal(id: string) {
    if (!window.confirm("Delete this journal story?")) return;
    setBusyId(id);
    try {
      await adminFetch(`journal/${id}`, { method: "DELETE" });
      setJournal((items) => items.filter((item) => item.id !== id));
      toast.success("Story deleted.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not delete the story."));
    } finally {
      setBusyId(null);
    }
  }

  async function setJournalStatus(
    id: string,
    status: JournalRecord["status"],
  ) {
    setBusyId(id);
    try {
      const updated = await adminFetch<JournalRecord>(`journal/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setJournal((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      toast.success(
        status === "published"
          ? "Story published."
          : "Story moved to draft.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the story status."),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewDraft.name.trim() || reviewDraft.quote.trim().length < 10) {
      toast.error("Reviewer name and a quote (10+ characters) are required.");
      return;
    }
    setSavingReview(true);
    try {
      const created = await adminFetch<ReviewRecord>("reviews", {
        method: "POST",
        body: JSON.stringify({
          name: reviewDraft.name.trim(),
          location: reviewDraft.location.trim() || undefined,
          stay: reviewDraft.stay.trim() || undefined,
          rating: reviewDraft.rating,
          quote: reviewDraft.quote.trim(),
        }),
      });
      setReviews((items) => [created, ...items]);
      setReviewOpen(false);
      setReviewDraft(emptyReviewDraft);
      toast.success("Review added.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not add the review."));
    } finally {
      setSavingReview(false);
    }
  }

  async function updateReviewStatus(
    id: string,
    status: ReviewRecord["status"],
  ) {
    setBusyId(id);
    try {
      const updated = await adminFetch<ReviewRecord>(`reviews/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setReviews((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      toast.success(`Review ${status}.`);
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the review."),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function deleteReview(id: string) {
    if (!window.confirm("Delete this review?")) return;
    setBusyId(id);
    try {
      await adminFetch(`reviews/${id}`, { method: "DELETE" });
      setReviews((items) => items.filter((item) => item.id !== id));
      toast.success("Review deleted.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not delete the review."));
    } finally {
      setBusyId(null);
    }
  }

  async function unsubscribeSubscriber(id: string) {
    setBusyId(id);
    try {
      const updated = await adminFetch<SubscriberRecord>(
        `newsletter/${id}/unsubscribe`,
        { method: "PATCH" },
      );
      setSubscribers((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      toast.success("Subscriber marked as unsubscribed.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the subscriber."),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSubscriber(id: string) {
    if (!window.confirm("Delete this newsletter subscriber?")) return;
    setBusyId(id);
    try {
      await adminFetch(`newsletter/${id}`, { method: "DELETE" });
      setSubscribers((items) => items.filter((item) => item.id !== id));
      toast.success("Subscriber deleted.");
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not delete the subscriber."),
      );
    } finally {
      setBusyId(null);
    }
  }

  const eventColumns: AdminColumn<SiteEventRecord>[] = [
    {
      key: "title",
      header: "Event",
      render: (event) => (
        <div>
          <p className="type-label-md text-on-surface">{event.title}</p>
          <p className="type-body-sm mt-0.5 text-on-surface-variant">
            {event.category} · {event.time}
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (event) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {formatIsoDate(event.date, "d MMM yyyy")}
        </span>
      ),
    },
    {
      key: "price",
      header: "Price",
      render: (event) => (
        <span className="type-body-sm text-on-surface-variant">
          {event.price || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (event) => <AdminStatusBadge status={event.status} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (event) => (
        <div className="flex items-center justify-end gap-3">
          {canUpdateEvent ? (
            <AdminToggle
              checked={event.status === "published"}
              disabled={busyId === event.id}
              onChange={(checked) =>
                void setEventStatus(
                  event.id,
                  checked ? "published" : "draft",
                )
              }
              label="Published"
              className="items-center whitespace-nowrap"
            />
          ) : null}
          {canUpdateEvent || canDeleteEvent ? (
            <div className="flex gap-1">
              {canUpdateEvent ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEventEdit(event)}
                  iconLeft={<AdminIcon name="edit" className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>
              ) : null}
              {canDeleteEvent ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busyId === event.id}
                  onClick={() => void deleteEvent(event.id)}
                  iconLeft={<AdminIcon name="trash" className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
              ) : null}
            </div>
          ) : (
            <span className="type-body-sm text-outline">—</span>
          )}
        </div>
      ),
    },
  ];

  const journalColumns: AdminColumn<JournalRecord>[] = [
    {
      key: "title",
      header: "Story",
      render: (entry) => (
        <div>
          <p className="type-label-md text-on-surface">{entry.title}</p>
          <p className="type-body-sm mt-0.5 text-on-surface-variant">
            {entry.category}
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (entry) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {formatIsoDate(entry.date, "d MMM yyyy")}
        </span>
      ),
    },
    {
      key: "readTime",
      header: "Read time",
      render: (entry) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {entry.readTime}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (entry) => <AdminStatusBadge status={entry.status} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (entry) => (
        <div className="flex items-center justify-end gap-3">
          {canUpdateJournal ? (
            <AdminToggle
              checked={entry.status === "published"}
              disabled={busyId === entry.id}
              onChange={(checked) =>
                void setJournalStatus(
                  entry.id,
                  checked ? "published" : "draft",
                )
              }
              label="Published"
              className="items-center whitespace-nowrap"
            />
          ) : null}
          {canUpdateJournal || canDeleteJournal ? (
            <div className="flex gap-1">
              {canUpdateJournal ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openJournalEdit(entry)}
                  iconLeft={<AdminIcon name="edit" className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>
              ) : null}
              {canDeleteJournal ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busyId === entry.id}
                  onClick={() => void deleteJournal(entry.id)}
                  iconLeft={<AdminIcon name="trash" className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
              ) : null}
            </div>
          ) : (
            <span className="type-body-sm text-outline">—</span>
          )}
        </div>
      ),
    },
  ];

  const subscriberColumns: AdminColumn<SubscriberRecord>[] = [
    {
      key: "email",
      header: "Email",
      render: (item) => (
        <span className="type-body-sm text-on-surface">{item.email}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => (
        <Badge
          tone={item.status === "active" ? "primary" : "neutral"}
        >
          {item.status}
        </Badge>
      ),
    },
    {
      key: "created",
      header: "Subscribed",
      render: (item) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {formatIsoDate(item.createdAt, "d MMM yyyy")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (item) =>
        canManageNewsletter ? (
          <div className="flex justify-end gap-1">
            {item.status === "active" ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={busyId === item.id}
                onClick={() => void unsubscribeSubscriber(item.id)}
              >
                Unsubscribe
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              disabled={busyId === item.id}
              onClick={() => void deleteSubscriber(item.id)}
              iconLeft={<AdminIcon name="trash" className="h-3.5 w-3.5" />}
            >
              Delete
            </Button>
          </div>
        ) : (
          <span className="type-body-sm text-outline">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminTabs
        tabs={availableTabs.map((tab) => ({
          ...tab,
          count:
            tab.id === "sections"
              ? sections.length
              : tab.id === "events"
                ? events.length
                : tab.id === "gallery"
                  ? gallery.length
                  : tab.id === "journal"
                    ? journal.length
                    : tab.id === "reviews"
                      ? reviews.length
                      : subscribers.length,
        }))}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Content sections"
      />

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
            <span className="type-body-sm">Loading content…</span>
          </div>
        ) : null}

        {!loading && activeTab === "sections" ? (
          <AdminSectionCard
            title="Home page sections"
            description={`${enabledCount} of ${sections.length} sections are enabled for ${website.name}.`}
            action={
              canManageSections ? (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={savingSections}
                  onClick={() => void saveSections()}
                >
                  {savingSections ? "Saving…" : "Save changes"}
                </Button>
              ) : null
            }
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-outline-variant/40">
              {sections.map(([key, enabled]) => (
                <li key={key} className="px-5 py-4 md:px-6">
                  <AdminToggle
                    checked={enabled}
                    disabled={!canManageSections}
                    onChange={(checked) => toggleSection(key, checked)}
                    label={key.charAt(0).toUpperCase() + key.slice(1)}
                    description={
                      sectionDescriptions[key] ??
                      "Toggle this section on the client site."
                    }
                  />
                </li>
              ))}
            </ul>
            <p className="type-body-sm border-t border-outline-variant/50 bg-surface-low px-5 py-3 text-on-surface-variant md:px-6">
              Changes are saved to the client profile settings.
            </p>
          </AdminSectionCard>
        ) : null}

        {!loading && activeTab === "events" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Seasonal events and gatherings shown on the client site.
              </p>
              {canCreateEvent ? (
                <Button
                  variant="primary"
                  size="sm"
                  iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                  onClick={openEventCreate}
                >
                  New event
                </Button>
              ) : null}
            </div>
            <AdminDataTable
              columns={eventColumns}
              rows={events}
              getRowKey={(event) => event.id}
              emptyTitle="No events yet"
              emptyDescription="Create a seasonal event to show it on the site."
              emptyIcon="calendar"
            />
          </div>
        ) : null}

        {!loading && activeTab === "gallery" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                {gallery.length} photos and films in the client gallery.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {canUpdateGallery ? (
                  <Button
                    variant="outline"
                    size="sm"
                    iconLeft={
                      <AdminIcon name="filter" className="h-3.5 w-3.5" />
                    }
                    onClick={() => setCategoriesOpen(true)}
                  >
                    Manage categories
                  </Button>
                ) : null}
                {canCreateGallery ? (
                  <Button
                    variant="primary"
                    size="sm"
                    iconLeft={
                      <AdminIcon name="upload" className="h-3.5 w-3.5" />
                    }
                    onClick={openUpload}
                  >
                    Upload media
                  </Button>
                ) : null}
              </div>
            </div>
            {gallery.length === 0 ? (
              <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
                <AdminEmptyState
                  icon="gallery"
                  title="No gallery items yet"
                  description="Upload photos to showcase the property."
                  action={
                    canCreateGallery ? (
                      <Button variant="primary" size="sm" onClick={openUpload}>
                        Upload media
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {gallery.map((item) => (
                  <Card
                    key={item.id}
                    variant="outlined"
                    padding="none"
                    className="overflow-hidden"
                  >
                    <div className="relative aspect-[4/3] bg-surface-container">
                      <Image
                        src={item.src}
                        alt={item.alt}
                        fill
                        unoptimized={
                          item.src.startsWith("data:") ||
                          item.src.startsWith("/api/")
                        }
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                        className="object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone="light">
                          {galleryCategoryName(item.category)}
                        </Badge>
                        {item.pinned ? (
                          <Badge tone="secondary">
                            <AdminIcon
                              name="pin"
                              className="h-3 w-3"
                            />
                            Pinned
                          </Badge>
                        ) : null}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <p className="type-body-sm line-clamp-2 text-on-surface">
                        {item.caption}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        {canUpdateGallery ? (
                          <AdminToggle
                            checked={item.status === "published"}
                            disabled={busyId === item.id}
                            onChange={(checked) =>
                              void setGalleryStatus(
                                item.id,
                                checked ? "published" : "draft",
                              )
                            }
                            label="Published"
                            className="items-center"
                          />
                        ) : (
                          <Badge tone="neutral">
                            {item.status === "published"
                              ? "Published"
                              : "Draft"}
                          </Badge>
                        )}
                        {canUpdateGallery || canDeleteGallery ? (
                          <div className="flex items-center gap-1">
                            {canUpdateGallery ? (
                              <Button
                                variant={item.pinned ? "secondary" : "ghost"}
                                size="sm"
                                disabled={busyId === item.id}
                                onClick={() =>
                                  void setGalleryPinned(item.id, !item.pinned)
                                }
                                iconLeft={
                                  <AdminIcon
                                    name="pin"
                                    className="h-3.5 w-3.5"
                                  />
                                }
                              >
                                {item.pinned ? "Unpin" : "Pin"}
                              </Button>
                            ) : null}
                            {canDeleteGallery ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={busyId === item.id}
                                onClick={() => void deleteGalleryItem(item.id)}
                                iconLeft={
                                  <AdminIcon
                                    name="trash"
                                    className="h-3.5 w-3.5"
                                  />
                                }
                              >
                                Remove
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {!loading && activeTab === "journal" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Stories and guides published on the client site.
              </p>
              {canCreateJournal ? (
                <Button
                  variant="primary"
                  size="sm"
                  iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                  onClick={openJournalCreate}
                >
                  New story
                </Button>
              ) : null}
            </div>
            <AdminDataTable
              columns={journalColumns}
              rows={journal}
              getRowKey={(entry) => entry.id}
              emptyTitle="No journal stories yet"
              emptyDescription="Write a story to share it in the journal section."
              emptyIcon="journal"
            />
          </div>
        ) : null}

        {!loading && activeTab === "reviews" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Guest stories shown in the reviews section.
              </p>
              {canCreateReview ? (
                <Button
                  variant="primary"
                  size="sm"
                  iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setReviewDraft(emptyReviewDraft);
                    setReviewOpen(true);
                  }}
                >
                  Add review
                </Button>
              ) : null}
            </div>
            {reviews.length === 0 ? (
              <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
                <AdminEmptyState
                  icon="reviews"
                  title="No reviews yet"
                  description="Guest reviews will appear here for moderation."
                />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {reviews.map((review) => (
                  <Card key={review.id} variant="outlined" padding="md">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1 text-secondary">
                        {Array.from({ length: review.rating }).map((_, index) => (
                          <AdminIcon
                            key={index}
                            name="star"
                            className="h-3.5 w-3.5 fill-current"
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={reviewStatusTone[review.status]}>
                          {review.status}
                        </Badge>
                        <Badge tone="neutral">
                          {review.stay ?? "Guest review"}
                        </Badge>
                      </div>
                    </div>
                    <p className="type-body-sm mt-4 text-on-surface">
                      “{review.quote}”
                    </p>
                    <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-outline-variant/50 pt-3">
                      <div>
                        <p className="type-label-md text-on-surface">
                          {review.name}
                        </p>
                        {review.location ? (
                          <p className="type-body-sm text-on-surface-variant">
                            {review.location}
                          </p>
                        ) : null}
                      </div>
                      {canUpdateReview || canDeleteReview ? (
                        <div className="flex flex-wrap gap-1">
                          {canUpdateReview && review.status !== "approved" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === review.id}
                              onClick={() =>
                                void updateReviewStatus(review.id, "approved")
                              }
                            >
                              Approve
                            </Button>
                          ) : null}
                          {canUpdateReview && review.status !== "rejected" ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busyId === review.id}
                              onClick={() =>
                                void updateReviewStatus(review.id, "rejected")
                              }
                            >
                              Reject
                            </Button>
                          ) : null}
                          {canDeleteReview ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busyId === review.id}
                              onClick={() => void deleteReview(review.id)}
                              iconLeft={
                                <AdminIcon
                                  name="trash"
                                  className="h-3.5 w-3.5"
                                />
                              }
                            >
                              Delete
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {!loading && activeTab === "newsletter" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <AdminSearchField
                value={subscriberQuery}
                onChange={setSubscriberQuery}
                placeholder="Search subscribers…"
                className="w-full sm:w-72"
              />
              <p className="type-body-sm text-on-surface-variant">
                {subscribers.length} subscriber
                {subscribers.length === 1 ? "" : "s"}
              </p>
            </div>
            <AdminDataTable
              columns={subscriberColumns}
              rows={filteredSubscribers}
              getRowKey={(item) => item.id}
              emptyTitle="No newsletter subscribers yet"
              emptyDescription="Signups from the garden letters form will appear here."
              emptyIcon="mail"
            />
          </div>
        ) : null}
      </div>

      <Modal
        open={uploadOpen}
        onClose={() => {
          if (!savingGallery) setUploadOpen(false);
        }}
        title="Upload gallery media"
        description="Choose an image, add a caption and preview it before adding it to the gallery."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingGallery}
              onClick={() => setUploadOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="gallery-upload-form"
              variant="primary"
              size="md"
              disabled={savingGallery}
            >
              {savingGallery ? "Adding…" : "Add to gallery"}
            </Button>
          </>
        }
      >
        <form
          id="gallery-upload-form"
          onSubmit={handleUpload}
          className="space-y-4"
          noValidate
        >
          <AdminImageUpload
            folder="gallery"
            label="Gallery image"
            description="JPEG, PNG, WebP or GIF up to 5 MB."
            value={uploadDraft.image}
            onChange={(image) =>
              setUploadDraft((current) => ({ ...current, image }))
            }
          />
          <InputField
            label="Caption"
            name="galleryCaption"
            placeholder="A quiet morning in the garden"
            value={uploadDraft.caption}
            onChange={(event) =>
              setUploadDraft((current) => ({
                ...current,
                caption: event.target.value,
              }))
            }
            required
          />
          <SelectField
            label="Category"
            name="galleryCategory"
            value={uploadDraft.category}
            onChange={(event) =>
              setUploadDraft((current) => ({
                ...current,
                category: event.target.value as GalleryRecord["category"],
              }))
            }
            hint="Add, rename or remove categories from Manage categories."
          >
            {galleryCategories.length === 0 ? (
              <option value="">No categories available</option>
            ) : (
              galleryCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))
            )}
          </SelectField>
        </form>
      </Modal>

      <Modal
        open={categoriesOpen}
        onClose={() => {
          if (!savingCategory && !categoryBusyId) setCategoriesOpen(false);
        }}
        title="Gallery categories"
        description="Add, rename or delete the filters shown on the client gallery."
        width="md"
        footer={
          <Button
            variant="outline"
            size="md"
            disabled={Boolean(categoryBusyId)}
            onClick={() => setCategoriesOpen(false)}
          >
            Done
          </Button>
        }
      >
        <div className="space-y-5">
          {canUpdateGallery ? (
          <form
            onSubmit={createCategory}
            className="flex flex-wrap items-end gap-3"
            noValidate
          >
            <InputField
              label="New category"
              name="newGalleryCategory"
              placeholder="Dining"
              value={newCategoryName}
              onChange={(event) => setNewCategoryName(event.target.value)}
              className="min-w-[200px] flex-1"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={savingCategory}
              iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
            >
              {savingCategory ? "Adding…" : "Add category"}
            </Button>
          </form>
          ) : null}

          {galleryCategories.length === 0 ? (
            <AdminEmptyState
              icon="gallery"
              title="No categories yet"
              description="Add a category before uploading gallery media."
            />
          ) : (
            <ul className="divide-y divide-outline-variant/40 rounded-xs border border-outline-variant/60">
              {galleryCategories.map((category) => {
                const count = gallery.filter(
                  (item) => item.category === category.id,
                ).length;
                const editing = editingCategoryId === category.id;
                const busy = categoryBusyId === category.id;
                return (
                  <li
                    key={category.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    {editing ? (
                      <div className="flex min-w-[200px] flex-1 flex-wrap items-end gap-2">
                        <InputField
                          name={`category-${category.id}`}
                          value={editingCategoryName}
                          onChange={(event) =>
                            setEditingCategoryName(event.target.value)
                          }
                          className="min-w-[160px] flex-1"
                        />
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={busy}
                          onClick={() => void saveCategoryName(category.id)}
                        >
                          Save
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={cancelEditCategory}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <p className="type-label-md text-on-surface">
                          {category.name}
                        </p>
                        <p className="type-body-sm text-on-surface-variant">
                          {category.id} · {count} item
                          {count === 1 ? "" : "s"}
                        </p>
                      </div>
                    )}
                    {!editing && canUpdateGallery ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => startEditCategory(category)}
                          iconLeft={
                            <AdminIcon name="edit" className="h-3.5 w-3.5" />
                          }
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => void deleteCategory(category)}
                          iconLeft={
                            <AdminIcon name="trash" className="h-3.5 w-3.5" />
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          <p className="type-body-sm text-on-surface-variant">
            Deleting a category in use moves its gallery items to the first
            remaining category. At least one category must be kept.
          </p>
        </div>
      </Modal>

      <Modal
        open={eventOpen}
        onClose={() => {
          if (!savingEvent) setEventOpen(false);
        }}
        title={eventDraft.id ? "Edit event" : "New event"}
        description="Events are shown in the celebrations section and can be enquired about."
        width="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingEvent}
              onClick={() => setEventOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="event-form"
              variant="primary"
              size="md"
              disabled={savingEvent}
            >
              {savingEvent
                ? "Saving…"
                : eventDraft.id
                  ? "Save changes"
                  : "Create event"}
            </Button>
          </>
        }
      >
        <form id="event-form" onSubmit={saveEvent} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Title"
              name="eventTitle"
              value={eventDraft.title}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              className="sm:col-span-2"
              required
            />
            <InputField
              label="Date"
              name="eventDate"
              type="date"
              value={eventDraft.date}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Time"
              name="eventTime"
              placeholder="11:00 AM – 4:00 PM"
              value={eventDraft.time}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  time: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Category"
              name="eventCategory"
              placeholder="Festival"
              value={eventDraft.category}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Price label (optional)"
              name="eventPrice"
              placeholder="NPR 2,500 / person"
              value={eventDraft.price}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  price: event.target.value,
                }))
              }
            />
            <InputField
              label="Enquiry type"
              name="eventEnquiryType"
              value={eventDraft.enquiryType}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  enquiryType: event.target.value,
                }))
              }
              required
            />
            <TextareaField
              label="Description"
              name="eventDescription"
              value={eventDraft.description}
              onChange={(event) =>
                setEventDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
            <AdminImageUpload
              folder="gallery"
              label="Event image"
              value={eventDraft.image}
              onChange={(image) =>
                setEventDraft((current) => ({ ...current, image }))
              }
              className="sm:col-span-2"
            />
          </div>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <AdminToggle
              checked={eventDraft.status === "published"}
              onChange={(checked) =>
                setEventDraft((current) => ({
                  ...current,
                  status: checked ? "published" : "draft",
                }))
              }
              label="Published on client site"
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={journalOpen}
        onClose={() => {
          if (!savingJournal) setJournalOpen(false);
        }}
        title={journalDraft.id ? "Edit story" : "New story"}
        description="Journal stories are published on the client site."
        width="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingJournal}
              onClick={() => setJournalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="journal-form"
              variant="primary"
              size="md"
              disabled={savingJournal}
            >
              {savingJournal
                ? "Saving…"
                : journalDraft.id
                  ? "Save changes"
                  : "Create story"}
            </Button>
          </>
        }
      >
        <form
          id="journal-form"
          onSubmit={saveJournal}
          className="space-y-4"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Title"
              name="journalTitle"
              value={journalDraft.title}
              onChange={(event) =>
                setJournalDraft((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              className="sm:col-span-2"
              required
            />
            <InputField
              label="Category"
              name="journalCategory"
              placeholder="Slow Living"
              value={journalDraft.category}
              onChange={(event) =>
                setJournalDraft((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Date"
              name="journalDate"
              type="date"
              value={journalDraft.date}
              onChange={(event) =>
                setJournalDraft((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Read time"
              name="journalReadTime"
              value={journalDraft.readTime}
              onChange={(event) =>
                setJournalDraft((current) => ({
                  ...current,
                  readTime: event.target.value,
                }))
              }
            />
            <TextareaField
              label="Excerpt"
              name="journalExcerpt"
              value={journalDraft.excerpt}
              onChange={(event) =>
                setJournalDraft((current) => ({
                  ...current,
                  excerpt: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
            <TextareaField
              label="Body"
              name="journalBody"
              hint="Separate paragraphs with a blank line."
              value={journalDraft.body}
              onChange={(event) =>
                setJournalDraft((current) => ({
                  ...current,
                  body: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
            <AdminImageUpload
              folder="gallery"
              label="Cover image"
              value={journalDraft.image}
              onChange={(image) =>
                setJournalDraft((current) => ({ ...current, image }))
              }
              className="sm:col-span-2"
            />
          </div>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <AdminToggle
              checked={journalDraft.status === "published"}
              onChange={(checked) =>
                setJournalDraft((current) => ({
                  ...current,
                  status: checked ? "published" : "draft",
                }))
              }
              label="Published on client site"
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={reviewOpen}
        onClose={() => {
          if (!savingReview) setReviewOpen(false);
        }}
        title="Add review"
        description="Add a guest review to the website reviews section."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingReview}
              onClick={() => setReviewOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="review-form"
              variant="primary"
              size="md"
              disabled={savingReview}
            >
              {savingReview ? "Adding…" : "Add review"}
            </Button>
          </>
        }
      >
        <form
          id="review-form"
          onSubmit={saveReview}
          className="space-y-4"
          noValidate
        >
          <InputField
            label="Guest name"
            name="reviewName"
            value={reviewDraft.name}
            onChange={(event) =>
              setReviewDraft((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Location (optional)"
              name="reviewLocation"
              value={reviewDraft.location}
              onChange={(event) =>
                setReviewDraft((current) => ({
                  ...current,
                  location: event.target.value,
                }))
              }
            />
            <InputField
              label="Stay (optional)"
              name="reviewStay"
              placeholder="Garden Villa · Nov 2026"
              value={reviewDraft.stay}
              onChange={(event) =>
                setReviewDraft((current) => ({
                  ...current,
                  stay: event.target.value,
                }))
              }
            />
          </div>
          <SelectField
            label="Rating"
            name="reviewRating"
            value={String(reviewDraft.rating)}
            onChange={(event) =>
              setReviewDraft((current) => ({
                ...current,
                rating: Number(event.target.value),
              }))
            }
          >
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>
                {rating} star{rating === 1 ? "" : "s"}
              </option>
            ))}
          </SelectField>
          <TextareaField
            label="Quote"
            name="reviewQuote"
            value={reviewDraft.quote}
            onChange={(event) =>
              setReviewDraft((current) => ({
                ...current,
                quote: event.target.value,
              }))
            }
            required
          />
        </form>
      </Modal>
    </div>
  );
}
