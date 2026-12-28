"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { TextareaField } from "@/components/ui/TextareaField";
import { RotateCcwIcon, SaveIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { defaultPackages, type Package } from "@/lib/content";
import { packagesUpdateSchema } from "@/lib/validation";

function clonePackages(source: Package[]): Package[] {
  return source.map((pkg) => ({ ...pkg, inclusions: [...pkg.inclusions] }));
}

export function PackageManagerModal({
  open,
  onClose,
  packages,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  packages: Package[];
  onSaved: (packages: Package[]) => void;
}) {
  const [draft, setDraft] = useState<Package[]>(() => clonePackages(packages));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updatePackage(id: string, patch: Partial<Package>) {
    setDraft((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    setError("");
  }

  async function save() {
    const cleaned = draft.map((pkg) => ({
      ...pkg,
      name: pkg.name.trim(),
      unit: pkg.unit.trim(),
      description: pkg.description.trim(),
      badge: pkg.badge?.trim() || undefined,
      price: Number.isFinite(pkg.price) ? pkg.price : 0,
      inclusions: pkg.inclusions.map((item) => item.trim()).filter(Boolean),
    }));

    const parsed = packagesUpdateSchema.safeParse({ packages: cleaned });
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Please review the package details.";
      setError(message);
      toast.error("Packages not saved", { description: message });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/packages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packages: parsed.data.packages }),
      });
      const result = (await response.json()) as {
        error?: string;
        packages?: Package[];
      };
      if (!response.ok || !result.packages) {
        throw new Error(result.error ?? "Could not save the packages.");
      }
      onSaved(result.packages);
      toast.success("Packages updated", {
        description: "The Packages section now reflects your changes.",
      });
      onClose();
    } catch (saveError) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : "Could not save the packages. Please try again.";
      setError(message);
      toast.error("Packages not saved", { description: message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Staff demo · Manage packages"
      description="Edit names, prices, inclusions and availability. Changes are saved to the local data store and update the Packages section immediately."
      width="lg"
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            size="md"
            disabled={saving}
            iconLeft={<RotateCcwIcon className="h-4 w-4" />}
            onClick={() => {
              setDraft(clonePackages(defaultPackages));
              setError("");
              toast.info("Draft reset to the original packages.");
            }}
          >
            Reset to defaults
          </Button>
          <Button variant="outline" size="md" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={saving}
            iconLeft={<SaveIcon className="h-4 w-4" />}
            onClick={save}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {error ? (
          <p
            role="alert"
            className="rounded-xs border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
          >
            {error}
          </p>
        ) : null}

        {draft.map((pkg, index) => (
          <section
            key={pkg.id}
            className={cn(
              "rounded-xs border p-5 transition-colors duration-150",
              pkg.active
                ? "border-outline-variant/60 bg-surface-lowest"
                : "border-outline-variant/40 bg-surface-low opacity-75",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="type-label-sm tabular-nums text-secondary uppercase">
                  0{index + 1}
                </span>
                <h3 className="type-title-md text-on-surface">{pkg.name}</h3>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={pkg.active}
                  onChange={(event) =>
                    updatePackage(pkg.id, { active: event.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span className="type-label-md uppercase text-on-surface-variant">
                  {pkg.active ? "Visible on site" : "Hidden"}
                </span>
              </label>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <InputField
                id={`pkg-name-${pkg.id}`}
                label="Package name"
                value={pkg.name}
                onChange={(event) =>
                  updatePackage(pkg.id, { name: event.target.value })
                }
              />
              <InputField
                id={`pkg-price-${pkg.id}`}
                type="number"
                min={0}
                step={100}
                label="Price (NPR)"
                value={Number.isFinite(pkg.price) ? pkg.price : 0}
                onChange={(event) =>
                  updatePackage(pkg.id, {
                    price:
                      event.target.value === ""
                        ? 0
                        : Number(event.target.value),
                  })
                }
              />
              <InputField
                id={`pkg-unit-${pkg.id}`}
                label="Price unit"
                placeholder="for two · 2 nights"
                value={pkg.unit}
                onChange={(event) =>
                  updatePackage(pkg.id, { unit: event.target.value })
                }
              />
              <InputField
                id={`pkg-badge-${pkg.id}`}
                label="Badge (optional)"
                placeholder="Weekend favourite"
                value={pkg.badge ?? ""}
                onChange={(event) =>
                  updatePackage(pkg.id, { badge: event.target.value })
                }
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextareaField
                id={`pkg-description-${pkg.id}`}
                label="Description"
                rows={3}
                value={pkg.description}
                onChange={(event) =>
                  updatePackage(pkg.id, { description: event.target.value })
                }
              />
              <TextareaField
                id={`pkg-inclusions-${pkg.id}`}
                label="Inclusions (one per line)"
                rows={4}
                value={pkg.inclusions.join("\n")}
                onChange={(event) =>
                  updatePackage(pkg.id, {
                    inclusions: event.target.value.split("\n"),
                  })
                }
              />
            </div>

            <label className="mt-4 inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={pkg.perPerson}
                onChange={(event) =>
                  updatePackage(pkg.id, { perPerson: event.target.checked })
                }
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <span className="type-body-sm text-on-surface-variant">
                Price is per person (estimates multiply by guest count)
              </span>
            </label>
          </section>
        ))}
      </div>
    </Modal>
  );
}
