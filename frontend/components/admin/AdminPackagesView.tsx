"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { TextareaField } from "@/components/ui/TextareaField";
import { defaultPackages, type Package } from "@/lib/content";
import { formatNpr } from "@/lib/format";
import { AdminEmptyState } from "./AdminEmptyState";
import { AdminIcon } from "./AdminIcon";
import { AdminImageUpload } from "./AdminImageUpload";
import { AdminSearchField } from "./AdminSearchField";
import { AdminTabs } from "./AdminTabs";
import { AdminToggle } from "./AdminToggle";

type TabId = "all" | "active" | "hidden";

type PackageDraft = {
  id?: string;
  name: string;
  price: number;
  unit: string;
  perPerson: boolean;
  description: string;
  inclusions: string;
  image: string;
  badge: string;
  active: boolean;
};

const emptyDraft: PackageDraft = {
  name: "",
  price: 0,
  unit: "",
  perPerson: false,
  description: "",
  inclusions: "",
  image: defaultPackages[0]?.image ?? "",
  badge: "",
  active: true,
};

function toDraft(pkg: Package): PackageDraft {
  return {
    id: pkg.id,
    name: pkg.name,
    price: pkg.price,
    unit: pkg.unit,
    perPerson: pkg.perPerson,
    description: pkg.description,
    inclusions: pkg.inclusions.join("\n"),
    image: pkg.image,
    badge: pkg.badge ?? "",
    active: pkg.active,
  };
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "package"
  );
}

export function AdminPackagesView() {
  const [packages, setPackages] = useState<Package[]>(defaultPackages);
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<PackageDraft>(emptyDraft);

  const counts = useMemo(
    () => ({
      all: packages.length,
      active: packages.filter((pkg) => pkg.active).length,
      hidden: packages.filter((pkg) => !pkg.active).length,
    }),
    [packages],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (activeTab === "active" && !pkg.active) return false;
      if (activeTab === "hidden" && pkg.active) return false;
      if (!normalized) return true;
      return `${pkg.name} ${pkg.description} ${pkg.unit}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [activeTab, packages, query]);

  function openCreate() {
    setDraft(emptyDraft);
    setModalOpen(true);
  }

  function openEdit(pkg: Package) {
    setDraft(toDraft(pkg));
    setModalOpen(true);
  }

  function toggleActive(id: string, active: boolean) {
    setPackages((items) =>
      items.map((pkg) => (pkg.id === id ? { ...pkg, active } : pkg)),
    );
    toast.success(active ? "Package shown on site (UI preview)." : "Package hidden (UI preview).");
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim() || !draft.unit.trim()) {
      toast.error("Package name and price unit are required.");
      return;
    }
    const inclusions = draft.inclusions
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const saved: Package = {
      id: draft.id ?? `${slugify(draft.name)}-${Date.now().toString(36)}`,
      name: draft.name.trim(),
      price: Number.isFinite(draft.price) ? draft.price : 0,
      unit: draft.unit.trim(),
      perPerson: draft.perPerson,
      description: draft.description.trim(),
      inclusions,
      image: draft.image.trim() || defaultPackages[0]?.image || "",
      badge: draft.badge.trim() || undefined,
      active: draft.active,
    };
    setPackages((items) => {
      const exists = items.some((pkg) => pkg.id === saved.id);
      return exists
        ? items.map((pkg) => (pkg.id === saved.id ? saved : pkg))
        : [saved, ...items];
    });
    setModalOpen(false);
    toast.success(
      draft.id ? "Package updated (UI preview)." : "Package created (UI preview).",
    );
  }

  return (
    <div className="space-y-5">
      <AdminTabs
        tabs={[
          { id: "all", label: "All packages", count: counts.all },
          { id: "active", label: "Visible", count: counts.active },
          { id: "hidden", label: "Hidden", count: counts.hidden },
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Filter packages"
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <AdminSearchField
          value={query}
          onChange={setQuery}
          placeholder="Search packages…"
          className="w-full sm:w-72"
        />
        <Button
          variant="primary"
          size="sm"
          iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
          onClick={openCreate}
        >
          Add package
        </Button>
      </div>

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {filtered.length === 0 ? (
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
            <AdminEmptyState
              icon="package"
              title="No packages match your filters"
              description="Try a different tab or search term, or add a new package."
              action={
                <Button variant="primary" size="sm" onClick={openCreate}>
                  Add package
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((pkg) => (
              <Card
                key={pkg.id}
                variant="outlined"
                padding="none"
                className="flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] bg-surface-container">
                  {pkg.image ? (
                    <Image
                      src={pkg.image}
                      alt={pkg.name}
                      fill
                      unoptimized={pkg.image.startsWith("data:")}
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover"
                    />
                  ) : null}
                  {pkg.badge ? (
                    <span className="type-label-sm absolute top-3 left-3 rounded-xs bg-surface-lowest/95 px-2.5 py-1 uppercase text-primary shadow-soft backdrop-blur-sm">
                      {pkg.badge}
                    </span>
                  ) : null}
                  {!pkg.active ? (
                    <span className="type-label-sm absolute top-3 right-3 rounded-xs bg-inverse-surface/80 px-2.5 py-1 uppercase text-inverse-on-surface">
                      Hidden
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="type-title-md text-on-surface">
                        {pkg.name}
                      </h3>
                      <p className="type-body-sm mt-0.5 text-on-surface-variant">
                        {pkg.unit}
                      </p>
                    </div>
                    <p className="type-label-md shrink-0 text-primary">
                      {formatNpr(pkg.price)}
                    </p>
                  </div>
                  <p className="type-body-sm mt-3 line-clamp-3 text-on-surface-variant">
                    {pkg.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {pkg.inclusions.slice(0, 2).map((item) => (
                      <span
                        key={item}
                        className="type-label-sm rounded-xs bg-surface-low px-2 py-1 text-on-surface-variant"
                      >
                        {item}
                      </span>
                    ))}
                    {pkg.inclusions.length > 2 ? (
                      <span className="type-label-sm rounded-xs bg-surface-low px-2 py-1 text-outline">
                        +{pkg.inclusions.length - 2} more
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-outline-variant/50 px-5 py-3.5">
                  <AdminToggle
                    checked={pkg.active}
                    onChange={(checked) => toggleActive(pkg.id, checked)}
                    label="Visible"
                    className="items-center"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(pkg)}
                    iconLeft={<AdminIcon name="edit" className="h-3.5 w-3.5" />}
                  >
                    Edit
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? "Edit package" : "Add package"}
        description="Update the package details shown on the client site. This is a UI preview — changes are local to this session."
        width="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="package-form"
              variant="primary"
              size="md"
            >
              {draft.id ? "Save changes" : "Create package"}
            </Button>
          </>
        }
      >
        <form id="package-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Package name"
              name="name"
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Price (NPR)"
              name="price"
              type="number"
              min={0}
              step={100}
              value={draft.price}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  price: Number(event.target.value) || 0,
                }))
              }
            />
            <InputField
              label="Price unit"
              name="unit"
              placeholder="for two · 2 nights"
              value={draft.unit}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  unit: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Badge (optional)"
              name="badge"
              placeholder="Weekend favourite"
              value={draft.badge}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  badge: event.target.value,
                }))
              }
            />
            <TextareaField
              label="Description"
              name="description"
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
            <TextareaField
              label="Inclusions"
              name="inclusions"
              hint="One inclusion per line."
              value={draft.inclusions}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  inclusions: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
            <AdminImageUpload
              folder="packages"
              label="Package image"
              description="Shown on the package card in the client site."
              value={draft.image}
              onChange={(image) =>
                setDraft((current) => ({ ...current, image }))
              }
              className="sm:col-span-2"
            />
          </div>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <AdminToggle
              checked={draft.active}
              onChange={(active) =>
                setDraft((current) => ({ ...current, active }))
              }
              label="Visible on client site"
              description="Hidden packages stay in the workspace but are not shown to guests."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
