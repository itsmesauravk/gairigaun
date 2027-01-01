"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { resolveAssetUrl } from "@/lib/api/client";
import { useEffect, useMemo, useState } from "react";
import Image from "@/components/ui/AppImage";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowRightIcon, PlayIcon, VolumeIcon } from "@/components/ui/icons";
import {
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";
import { cn } from "@/lib/cn";
import type {
  GalleryCategoryOption,
  GalleryItem,
} from "@/lib/content";

type FilterId = string;

const aspectClasses: Record<NonNullable<GalleryItem["span"]> | "default", string> = {
  wide: "aspect-[4/3]",
  tall: "aspect-[3/4]",
  default: "aspect-[5/4]",
};

export function Gallery({
  showViewMore = true,
  maxItems,
}: {
  showViewMore?: boolean;
  maxItems?: number;
}) {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  const enabled = configReady && website.features.gallery;
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [categories, setCategories] = useState<GalleryCategoryOption[]>([]);
  const [filter, setFilter] = useState<FilterId>("all");
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [videoItem, setVideoItem] = useState<GalleryItem | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    publicApiFetch("/api/gallery", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          data:
            | {
                items?: GalleryItem[];
                categories?: GalleryCategoryOption[];
              }
            | null,
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.items)) {
            setItems(data.items);
          }
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            setCategories(data.categories);
          }
        },
      )
      .catch(() => {
        // Leave the gallery empty when the API is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const filters = useMemo<{ id: FilterId; label: string }[]>(
    () => [
      { id: "all", label: "All" },
      ...categories.map((category) => ({
        id: category.id,
        label: category.name,
      })),
    ],
    [categories],
  );

  const activeFilter =
    filter === "all" ||
    categories.some((category) => category.id === filter)
      ? filter
      : "all";

  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? id;

  const visibleItems = useMemo(
    () =>
      activeFilter === "all"
        ? items
        : items.filter((item) => item.category === activeFilter),
    [items, activeFilter],
  );

  const displayedItems = useMemo(
    () =>
      maxItems && visibleItems.length > maxItems
        ? visibleItems.slice(0, maxItems)
        : visibleItems,
    [visibleItems, maxItems],
  );
  const hasMoreItems = displayedItems.length < visibleItems.length;

  const photoItems = useMemo(
    () => displayedItems.filter((item) => !item.videoSrc),
    [displayedItems],
  );

  const slides = useMemo(
    () =>
      photoItems.map((item) => ({
        src: resolveAssetUrl(item.src),
        alt: item.alt,
        title: item.caption,
      })),
    [photoItems],
  );

  function selectFilter(next: FilterId) {
    setFilter(next);
    setLightboxIndex(-1);
  }

  function openItem(item: GalleryItem) {
    if (item.videoSrc) {
      setVideoItem(item);
      return;
    }
    const index = photoItems.findIndex((photo) => photo.id === item.id);
    if (index >= 0) setLightboxIndex(index);
  }

  if (!enabled) return null;

  return (
    <Section tone="white" id="gallery">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <Reveal>
          <SectionHeading
            eyebrow="Gallery"
            title={`Life at ${website.shortName}, frame by frame.`}
            description="Morning mist, villa verandas, garden dinners and the occasional bloom caught on film."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div
            role="tablist"
            aria-label="Filter gallery"
            className="flex flex-wrap gap-2"
          >
            {filters.map((item) => {
              const active = activeFilter === item.id;
              const count =
                item.id === "all"
                  ? items.length
                  : items.filter((entry) => entry.category === item.id).length;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectFilter(item.id)}
                  className={cn(
                    "type-label-md inline-flex items-center gap-2 rounded-full border px-4 py-2 uppercase transition-all duration-150 ease-out",
                    active
                      ? "border-primary bg-primary text-on-primary shadow-soft"
                      : "border-outline-variant bg-transparent text-on-surface-variant hover:border-primary/60 hover:text-primary",
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "type-label-sm tabular-nums",
                      active ? "text-on-primary/70" : "text-outline",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>
      </div>

      {visibleItems.length > 0 ? (
        <Reveal className="mt-10">
          <div className="columns-2 gap-3 md:gap-4 lg:columns-3">
            {displayedItems.map((item) => {
              const isVideo = Boolean(item.videoSrc);
              const aspect =
                isVideo || item.category === "video"
                  ? "aspect-[16/10]"
                  : aspectClasses[item.span ?? "default"];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openItem(item)}
                  aria-label={
                    isVideo
                      ? `Play video: ${item.caption}`
                      : `Open photo: ${item.caption}`
                  }
                  className={cn(
                    "group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-xs bg-surface-container text-left md:mb-4",
                    aspect,
                  )}
                >
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 420px"
                    className="object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.045]"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-95"
                  />

                  {isVideo ? (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-surface-lowest/20 text-white backdrop-blur-md transition-transform duration-300 ease-soft group-hover:scale-110 group-hover:bg-surface-lowest/30">
                        <PlayIcon className="ml-0.5 h-6 w-6 fill-current" />
                      </span>
                    </span>
                  ) : null}

                  <span className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    <Badge
                      tone="light"
                      className={
                        isVideo
                          ? "bg-primary/85 text-on-primary backdrop-blur-sm"
                          : "bg-surface-lowest/85 backdrop-blur-sm"
                      }
                    >
                      {isVideo ? (
                        <>
                          <VolumeIcon className="h-3 w-3" />
                          Film
                        </>
                      ) : (
                        categoryName(item.category)
                      )}
                    </Badge>
                    {item.pinned ? (
                      <Badge
                        tone="light"
                        className="bg-secondary/90 text-on-secondary backdrop-blur-sm"
                      >
                        Pinned
                      </Badge>
                    ) : null}
                  </span>

                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5 md:p-4">
                    <span className="type-body-sm font-bold text-white drop-shadow-sm">
                      {item.caption}
                    </span>
                    <span
                      aria-hidden
                      className="mb-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/40 text-white opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 sm:flex sm:-translate-x-1"
                    >
                      <PlayIcon className="ml-0.5 h-3 w-3 fill-current" />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>
      ) : (
        <Reveal className="mt-10">
          <div className="rounded-xs border border-dashed border-outline-variant bg-surface-low p-10 text-center">
            <p className="type-title-md text-on-surface">
              Nothing here just yet.
            </p>
            <p className="type-body-sm mt-1 text-on-surface-variant">
              Try another filter to explore the rest of the gallery.
            </p>
          </div>
        </Reveal>
      )}

      <p className="type-body-sm mt-6 text-on-surface-variant">
        Tap any frame to open it larger — films open with sound controls in the
        viewer.
        {hasMoreItems
          ? ` Showing ${displayedItems.length} of ${visibleItems.length}.`
          : ""}
      </p>

      {showViewMore ? (
        <div className="mt-8 flex justify-center">
          <Button
            href="/gallery"
            variant="outline"
            size="md"
            iconRight={<ArrowRightIcon className="h-4 w-4" />}
          >
            {hasMoreItems ? "Show more" : "View more"}
          </Button>
        </div>
      ) : null}

      <Lightbox
        open={lightboxIndex >= 0}
        close={() => setLightboxIndex(-1)}
        index={Math.max(lightboxIndex, 0)}
        slides={slides}
        styles={{
          container: { backgroundColor: "rgb(19 20 18 / 0.94)" },
        }}
      />

      <Modal
        open={videoItem !== null}
        onClose={() => setVideoItem(null)}
        title={videoItem?.caption}
        description={`Short film from ${website.name}`}
        width="lg"
        footer={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setVideoItem(null)}
          >
            Close film
          </Button>
        }
      >
        {videoItem?.videoSrc ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xs bg-inverse-surface">
              <video
                key={resolveAssetUrl(videoItem.videoSrc)}
                controls
                autoPlay
                muted
                loop
                playsInline
                poster={
                  videoItem.poster
                    ? resolveAssetUrl(videoItem.poster)
                    : undefined
                }
                className="h-auto max-h-[65svh] w-full object-contain"
              >
                <source src={resolveAssetUrl(videoItem.videoSrc)} type="video/mp4" />
                Your browser does not support embedded video. You can{" "}
                <a href={resolveAssetUrl(videoItem.videoSrc)} className="underline">
                  open the film directly
                </a>
                .
              </video>
            </div>
            <p className="type-body-sm text-on-surface-variant">
              {videoItem.alt}. Use the controls to pause, rewind or turn on
              sound.
            </p>
          </div>
        ) : null}
      </Modal>
    </Section>
  );
}
