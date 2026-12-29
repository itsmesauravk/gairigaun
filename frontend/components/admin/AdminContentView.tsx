"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { activeClient } from "@/config/client";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { galleryItems, seedReviews, type GalleryItem } from "@/lib/content";
import {
  sampleJournalEntries,
  sectionDescriptions,
} from "@/lib/admin/sample-data";
import type { JournalEntry } from "@/lib/admin/types";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminIcon } from "./AdminIcon";
import { AdminImageUpload } from "./AdminImageUpload";
import { AdminSectionCard } from "./AdminSectionCard";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";
import { AdminToggle } from "./AdminToggle";

type TabId = "sections" | "gallery" | "journal" | "reviews";

export function AdminContentView() {
  const [activeTab, setActiveTab] = useState<TabId>("sections");
  const [sections, setSections] = useState<[string, boolean][]>(() =>
    Object.entries(activeClient.features),
  );
  const [gallery, setGallery] = useState<GalleryItem[]>(galleryItems);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDraft, setUploadDraft] = useState<{
    image: string;
    caption: string;
    category: GalleryItem["category"];
  }>({ image: "", caption: "", category: "stay" });

  const enabledCount = useMemo(
    () => sections.filter(([, enabled]) => enabled).length,
    [sections],
  );

  function toggleSection(key: string, enabled: boolean) {
    setSections((items) =>
      items.map(([name, value]) => (name === key ? [name, enabled] : [name, value])),
    );
  }

  function openUpload() {
    setUploadDraft({ image: "", caption: "", category: "stay" });
    setUploadOpen(true);
  }

  function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadDraft.image) {
      toast.error("Choose an image to upload.");
      return;
    }
    if (!uploadDraft.caption.trim()) {
      toast.error("Add a short caption for the image.");
      return;
    }
    const item: GalleryItem = {
      id: `gallery-${Date.now()}`,
      src: uploadDraft.image,
      alt: uploadDraft.caption.trim(),
      caption: uploadDraft.caption.trim(),
      category: uploadDraft.category,
    };
    setGallery((items) => [item, ...items]);
    setUploadOpen(false);
    toast.success("Image added to the gallery (UI preview).");
  }

  const journalColumns: AdminColumn<JournalEntry>[] = [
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
          {entry.date}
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
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            toast.info(`Editing “${entry.title}” is not connected yet.`)
          }
          iconLeft={<AdminIcon name="edit" className="h-3.5 w-3.5" />}
        >
          Edit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminTabs
        tabs={[
          { id: "sections", label: "Page sections", count: sections.length },
          { id: "gallery", label: "Gallery", count: gallery.length },
          { id: "journal", label: "Journal", count: sampleJournalEntries.length },
          { id: "reviews", label: "Reviews", count: seedReviews.length },
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Content sections"
      />

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {activeTab === "sections" ? (
          <AdminSectionCard
            title="Home page sections"
            description={`${enabledCount} of ${sections.length} sections are enabled for ${activeClient.displayName}.`}
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  toast.success("Section settings saved (UI preview).")
                }
              >
                Save changes
              </Button>
            }
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-outline-variant/40">
              {sections.map(([key, enabled]) => (
                <li key={key} className="px-5 py-4 md:px-6">
                  <AdminToggle
                    checked={enabled}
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
              Changes are local to this session until the content API is
              connected.
            </p>
          </AdminSectionCard>
        ) : null}

        {activeTab === "gallery" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                {gallery.length} photos and films in the client gallery.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="upload" className="h-3.5 w-3.5" />}
                onClick={openUpload}
              >
                Upload media
              </Button>
            </div>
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
                      unoptimized={item.src.startsWith("data:")}
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                      className="object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5">
                      <Badge tone="light">{item.category}</Badge>
                    </span>
                  </div>
                  <div className="p-3.5">
                    <p className="type-body-sm line-clamp-2 text-on-surface">
                      {item.caption}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : null}

        {activeTab === "journal" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Stories and guides published on the client site.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={() => toast.info("Story editor is not connected yet.")}
              >
                New story
              </Button>
            </div>
            <AdminDataTable
              columns={journalColumns}
              rows={sampleJournalEntries}
              getRowKey={(entry) => entry.id}
            />
          </div>
        ) : null}

        {activeTab === "reviews" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Guest stories shown in the reviews section.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={() => toast.info("Review editor is not connected yet.")}
              >
                Add review
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {seedReviews.map((review) => (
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
                    <Badge tone="neutral">{review.stay ?? "Guest review"}</Badge>
                  </div>
                  <p className="type-body-sm mt-4 text-on-surface">
                    “{review.quote}”
                  </p>
                  <div className="mt-4 border-t border-outline-variant/50 pt-3">
                    <p className="type-label-md text-on-surface">
                      {review.name}
                    </p>
                    {review.location ? (
                      <p className="type-body-sm text-on-surface-variant">
                        {review.location}
                      </p>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload gallery media"
        description="Choose an image, add a caption and preview it before adding it to the gallery. This is a UI preview — files stay in this session."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              onClick={() => setUploadOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="gallery-upload-form"
              variant="primary"
              size="md"
            >
              Add to gallery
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
                category: event.target.value as GalleryItem["category"],
              }))
            }
          >
            <option value="stay">Stay</option>
            <option value="nature">Nature</option>
            <option value="events">Events</option>
          </SelectField>
        </form>
      </Modal>
    </div>
  );
}
