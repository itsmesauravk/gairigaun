"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "@/components/ui/AppImage";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { TextareaField } from "@/components/ui/TextareaField";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type { PackageRecord } from "@/lib/admin/types";
import { formatNpr } from "@/lib/format";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminEmptyState } from "./AdminEmptyState";
import { AdminIcon } from "./AdminIcon";
import { AdminImageUpload } from "./AdminImageUpload";
import { AdminSearchField } from "./AdminSearchField";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";
import { AdminToggle } from "./AdminToggle";
import { AdminViewToggle, type AdminViewMode } from "./AdminViewToggle";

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
  image: "",
  badge: "",
  active: true,
};

function toDraft(pkg: PackageRecord): PackageDraft {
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

export function AdminPackagesView({ currentUser }: { currentUser: AuthUser }) {
  const canManage = hasPermission(currentUser, "packages.manage");
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<AdminViewMode>("cards");
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<PackageDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function fetchPackages() {
    try {
      const data = await adminFetch<{ packages: PackageRecord[] }>("packages");
      setPackages(data.packages);
    } catch (error) {
      const message = getAdminErrorMessage(error, "Could not load packages.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  function retryPackages() {
    setLoading(true);
    setLoadError(null);
    void fetchPackages();
  }

  useEffect(() => {
    let active = true;
    adminFetch<{ packages: PackageRecord[] }>("packages")
      .then((data) => {
        if (active) setPackages(data.packages);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getAdminErrorMessage(error, "Could not load packages.");
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  function openEdit(pkg: PackageRecord) {
    setDraft(toDraft(pkg));
    setModalOpen(true);
  }

  async function toggleActive(id: string, active: boolean) {
    setUpdatingId(id);
    try {
      const updated = await adminFetch<PackageRecord>(`packages/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      setPackages((items) =>
        items.map((pkg) => (pkg.id === id ? updated : pkg)),
      );
      toast.success(
        active ? "Package shown on site." : "Package hidden from site.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update package visibility."),
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim() || !draft.unit.trim()) {
      toast.error("Package name and price unit are required.");
      return;
    }
    if (draft.description.trim().length < 5) {
      toast.error("Description must be at least 5 characters.");
      return;
    }

    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      price: Number.isFinite(draft.price)
        ? Math.max(0, Math.round(draft.price))
        : 0,
      unit: draft.unit.trim(),
      perPerson: draft.perPerson,
      description: draft.description.trim(),
      inclusions: draft.inclusions
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      image: draft.image.trim(),
      badge: draft.badge.trim() || undefined,
      active: draft.active,
    };

    try {
      const saved = draft.id
        ? await adminFetch<PackageRecord>(`packages/${draft.id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await adminFetch<PackageRecord>("packages", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      setPackages((items) => {
        const exists = items.some((pkg) => pkg.id === saved.id);
        return exists
          ? items.map((pkg) => (pkg.id === saved.id ? saved : pkg))
          : [...items, saved];
      });
      setModalOpen(false);
      toast.success(draft.id ? "Package updated." : "Package created.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not save the package."));
    } finally {
      setSaving(false);
    }
  }

  const columns: AdminColumn<PackageRecord>[] = [
    {
      key: "package",
      header: "Package",
      render: (pkg) => (
        <div className="flex min-w-[220px] items-center gap-3">
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs bg-surface-container">
            {pkg.image ? (
              <Image
                src={pkg.image}
                alt={pkg.name}
                fill
                unoptimized={
                  pkg.image.startsWith("data:") ||
                  pkg.image.startsWith("/api/")
                }
                sizes="64px"
                className="object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0">
            <p className="type-title-md truncate text-on-surface">{pkg.name}</p>
            <p className="type-body-sm truncate text-on-surface-variant">
              {pkg.unit}
              {pkg.perPerson ? " · per person" : ""}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      align: "right",
      render: (pkg) => (
        <span className="type-label-md whitespace-nowrap text-primary tabular-nums">
          {formatNpr(pkg.price)}
        </span>
      ),
    },
    {
      key: "inclusions",
      header: "Inclusions",
      render: (pkg) => (
        <span className="type-body-sm block max-w-[280px] truncate text-on-surface-variant">
          {pkg.inclusions.length > 0
            ? `${pkg.inclusions.slice(0, 2).join(" · ")}${
                pkg.inclusions.length > 2
                  ? ` · +${pkg.inclusions.length - 2} more`
                  : ""
              }`
            : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (pkg) => (
        <AdminStatusBadge status={pkg.active ? "active" : "hidden"} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (pkg) =>
        canManage ? (
          <div className="flex items-center justify-end gap-3">
            <AdminToggle
              checked={pkg.active}
              disabled={updatingId === pkg.id}
              onChange={(checked) => void toggleActive(pkg.id, checked)}
              label="Visible"
              className="items-center whitespace-nowrap"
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
        ) : (
          <span className="type-body-sm text-outline">—</span>
        ),
    },
  ];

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
        <div className="flex flex-wrap items-center gap-2">
          <AdminViewToggle value={view} onChange={setView} />
          {canManage ? (
            <Button
              variant="primary"
              size="sm"
              iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
              onClick={openCreate}
            >
              Add package
            </Button>
          ) : null}
        </div>
      </div>

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
            <span className="type-body-sm">Loading packages…</span>
          </div>
        ) : loadError ? (
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
            <AdminEmptyState
              icon="package"
              title="Could not load packages"
              description={loadError}
              action={
                <Button variant="outline" size="sm" onClick={retryPackages}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
            <AdminEmptyState
              icon="package"
              title="No packages match your filters"
              description="Try a different tab or search term, or add a new package."
              action={
                canManage ? (
                  <Button variant="primary" size="sm" onClick={openCreate}>
                    Add package
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : view === "cards" ? (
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
                      unoptimized={
                        pkg.image.startsWith("data:") ||
                        pkg.image.startsWith("/api/")
                      }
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
                        {pkg.perPerson ? " · per person" : ""}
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

                {canManage ? (
                  <div className="flex items-center justify-between gap-3 border-t border-outline-variant/50 px-5 py-3.5">
                    <AdminToggle
                      checked={pkg.active}
                      disabled={updatingId === pkg.id}
                      onChange={(checked) => void toggleActive(pkg.id, checked)}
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
                ) : null}
              </Card>
            ))}
          </div>
        ) : (
          <AdminDataTable
            columns={columns}
            rows={filtered}
            getRowKey={(pkg) => pkg.id}
          />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={draft.id ? "Edit package" : "Add package"}
        description="Update the package details shown on the client site."
        width="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={saving}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="package-form"
              variant="primary"
              size="md"
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : draft.id
                  ? "Save changes"
                  : "Create package"}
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
          <div className="space-y-4 rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <AdminToggle
              checked={draft.active}
              onChange={(active) =>
                setDraft((current) => ({ ...current, active }))
              }
              label="Visible on client site"
              description="Hidden packages stay in the workspace but are not shown to guests."
            />
            <AdminToggle
              checked={draft.perPerson}
              onChange={(perPerson) =>
                setDraft((current) => ({ ...current, perPerson }))
              }
              label="Price is per person"
              description="Multiply the package price by the number of guests."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
