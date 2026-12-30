"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { redirectToAdminLogout } from "@/lib/admin/api";
import { cn } from "@/lib/cn";
import { AdminIcon } from "./AdminIcon";

export type AdminImageFolder =
  | "general"
  | "packages"
  | "villas"
  | "gallery"
  | "branding";

type AdminImageUploadProps = {
  value: string;
  onChange: (value: string) => void;
  folder?: AdminImageFolder;
  label?: string;
  description?: string;
  aspect?: "video" | "square" | "wide";
  fit?: "cover" | "contain";
  className?: string;
  previewClassName?: string;
  disabled?: boolean;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const aspectClasses = {
  video: "aspect-[16/10]",
  square: "aspect-square",
  wide: "aspect-[16/9]",
};

export function AdminImageUpload({
  value,
  onChange,
  folder = "general",
  label,
  description,
  aspect = "video",
  fit = "cover",
  className,
  previewClassName,
  disabled = false,
}: AdminImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const preview = pendingPreview ?? value;
  const isDisabled = disabled || uploading;

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const response = await fetch("/api/admin/uploads", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json().catch(() => null)) as {
        url?: unknown;
        message?: unknown;
      } | null;

      if (response.status === 401) {
        redirectToAdminLogout();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok) {
        const message =
          typeof payload?.message === "string" && payload.message
            ? payload.message
            : "Image upload failed. Please try again.";
        throw new Error(message);
      }

      if (typeof payload?.url !== "string" || !payload.url) {
        throw new Error("The storage service returned an invalid URL.");
      }

      onChange(payload.url);
      setSelectedName(file.name);
      setPendingPreview(null);
      toast.success("Image uploaded.");
    } catch (error) {
      setPendingPreview(null);
      setSelectedName(null);
      toast.error(
        error instanceof Error
          ? error.message
          : "Image upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      setPendingPreview(reader.result);
      void uploadFile(file);
    };
    reader.onerror = () => toast.error("Could not read the selected image.");
    reader.readAsDataURL(file);
  }

  function handleRemove() {
    onChange("");
    setSelectedName(null);
    setPendingPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className={cn("space-y-2.5", className)}>
      {label || description ? (
        <div>
          {label ? (
            <p className="type-label-md uppercase text-on-surface-variant">
              {label}
            </p>
          ) : null}
          {description ? (
            <p className="type-body-sm mt-0.5 text-on-surface-variant">
              {description}
            </p>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "relative overflow-hidden rounded-xs border border-outline-variant/60 bg-surface-low",
          aspectClasses[aspect],
          previewClassName,
        )}
      >
        {preview ? (
          <Image
            src={preview}
            alt={label ?? "Selected image preview"}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 50vw"
            className={cn(
              fit === "contain" ? "object-contain p-3" : "object-cover",
              uploading ? "opacity-60" : undefined,
            )}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-on-surface-variant">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container">
              <AdminIcon name="image" className="h-4.5 w-4.5" />
            </span>
            <span className="type-body-sm">No image selected</span>
          </div>
        )}

        {uploading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-lowest/70 backdrop-blur-[1px]">
            <Loader2
              aria-hidden
              className="h-5 w-5 animate-spin text-primary"
            />
            <span className="type-label-sm uppercase text-primary">
              Uploading…
            </span>
          </div>
        ) : null}

        {selectedName && !uploading ? (
          <span className="type-label-sm absolute top-2.5 right-2.5 rounded-xs bg-primary px-2 py-1 uppercase text-on-primary shadow-soft">
            New preview
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isDisabled}
          onClick={() => inputRef.current?.click()}
          iconLeft={
            uploading ? (
              <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <AdminIcon name="upload" className="h-3.5 w-3.5" />
            )
          }
        >
          {uploading
            ? "Uploading…"
            : value
              ? "Replace image"
              : "Upload image"}
        </Button>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isDisabled}
            onClick={handleRemove}
            iconLeft={<AdminIcon name="trash" className="h-3.5 w-3.5" />}
          >
            Remove
          </Button>
        ) : null}
        {selectedName && !uploading ? (
          <span className="type-body-sm min-w-0 truncate text-on-surface-variant">
            Selected: {selectedName}
          </span>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        aria-label={label ?? "Upload image"}
        disabled={isDisabled}
        onChange={handleFile}
      />
    </div>
  );
}
