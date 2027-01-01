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
import type { VillaRecord } from "@/lib/admin/types";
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

type TabId = "all" | "published" | "draft";

type VillaDraft = {
  id?: string;
  name: string;
  tagline: string;
  description: string;
  details: string;
  rate: number;
  sleeps: number;
  image: string;
  badge: string;
  status: "published" | "draft";
};

const emptyDraft: VillaDraft = {
  name: "",
  tagline: "",
  description: "",
  details: "",
  rate: 0,
  sleeps: 2,
  image: "",
  badge: "",
  status: "draft",
};

function toDraft(villa: VillaRecord): VillaDraft {
  return {
    id: villa.id,
    name: villa.name,
    tagline: villa.tagline,
    description: villa.description,
    details: villa.details.join("\n"),
    rate: villa.rate,
    sleeps: villa.sleeps,
    image: villa.image,
    badge: villa.badge ?? "",
    status: villa.status,
  };
}

export function AdminVillasView({ currentUser }: { currentUser: AuthUser }) {
  const canManage = hasPermission(currentUser, "villas.manage");
  const [rows, setRows] = useState<VillaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<AdminViewMode>("cards");
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<VillaDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function fetchVillas() {
    try {
      const data = await adminFetch<VillaRecord[]>("villas");
      setRows(data);
    } catch (error) {
      const message = getAdminErrorMessage(error, "Could not load villas.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  function retryVillas() {
    setLoading(true);
    setLoadError(null);
    void fetchVillas();
  }

  useEffect(() => {
    let active = true;
    adminFetch<VillaRecord[]>("villas")
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getAdminErrorMessage(error, "Could not load villas.");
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
      all: rows.length,
      published: rows.filter((row) => row.status === "published").length,
      draft: rows.filter((row) => row.status === "draft").length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (activeTab !== "all" && row.status !== activeTab) return false;
      if (!normalized) return true;
      return `${row.name} ${row.tagline} ${row.description}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [activeTab, query, rows]);

  function openCreate() {
    setDraft(emptyDraft);
    setModalOpen(true);
  }

  function openEdit(villa: VillaRecord) {
    setDraft(toDraft(villa));
    setModalOpen(true);
  }

  async function setStatus(id: string, status: "published" | "draft") {
    setUpdatingId(id);
    try {
      const updated = await adminFetch<VillaRecord>(`villas/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setRows((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      toast.success(
        status === "published" ? "Villa published." : "Villa moved to draft.",
      );
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the villa status."),
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim() || !draft.tagline.trim()) {
      toast.error("Villa name and tagline are required.");
      return;
    }
    if (draft.name.trim().length < 2) {
      toast.error("Villa name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      tagline: draft.tagline.trim(),
      description: draft.description.trim(),
      details: draft.details
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      rate: Number.isFinite(draft.rate) ? Math.max(0, Math.round(draft.rate)) : 0,
      sleeps: Math.max(1, Math.round(Number(draft.sleeps) || 1)),
      image: draft.image.trim(),
      badge: draft.badge.trim() || undefined,
      status: draft.status,
    };

    try {
      const saved = draft.id
        ? await adminFetch<VillaRecord>(`villas/${draft.id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await adminFetch<VillaRecord>("villas", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      setRows((items) => {
        const exists = items.some((item) => item.id === saved.id);
        return exists
          ? items.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...items];
      });
      setModalOpen(false);
      toast.success(draft.id ? "Villa updated." : "Villa created.");
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not save the villa."));
    } finally {
      setSaving(false);
    }
  }

  const columns: AdminColumn<VillaRecord>[] = [
    {
      key: "villa",
      header: "Villa",
      render: (villa) => (
        <div className="flex min-w-[220px] items-center gap-3">
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs bg-surface-container">
            {villa.image ? (
              <Image
                src={villa.image}
                alt={villa.name}
                fill
                unoptimized={
                  villa.image.startsWith("data:") ||
                  villa.image.startsWith("/api/")
                }
                sizes="64px"
                className="object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0">
            <p className="type-title-md truncate text-on-surface">
              {villa.name}
            </p>
            <p className="type-body-sm truncate text-on-surface-variant">
              {villa.tagline}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "rate",
      header: "Rate",
      align: "right",
      render: (villa) => (
        <span className="type-label-md whitespace-nowrap text-primary tabular-nums">
          {formatNpr(villa.rate)}
          <span className="type-body-sm font-normal text-on-surface-variant">
            {" "}
            / night
          </span>
        </span>
      ),
    },
    {
      key: "sleeps",
      header: "Sleeps",
      align: "center",
      render: (villa) => <span className="tabular-nums">{villa.sleeps}</span>,
    },
    {
      key: "details",
      header: "Details",
      render: (villa) => (
        <span className="type-body-sm block max-w-[240px] truncate text-on-surface-variant">
          {villa.details.length > 0 ? villa.details.join(" · ") : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (villa) => <AdminStatusBadge status={villa.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (villa) =>
        canManage ? (
          <div className="flex items-center justify-end gap-3">
            <AdminToggle
              checked={villa.status === "published"}
              disabled={updatingId === villa.id}
              onChange={(checked) =>
                void setStatus(villa.id, checked ? "published" : "draft")
              }
              label="Published"
              className="items-center whitespace-nowrap"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => openEdit(villa)}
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
          { id: "all", label: "All villas", count: counts.all },
          { id: "published", label: "Published", count: counts.published },
          { id: "draft", label: "Drafts", count: counts.draft },
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Filter villas"
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <AdminSearchField
          value={query}
          onChange={setQuery}
          placeholder="Search villas…"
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
              Add villa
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
            <span className="type-body-sm">Loading villas…</span>
          </div>
        ) : loadError ? (
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
            <AdminEmptyState
              icon="villa"
              title="Could not load villas"
              description={loadError}
              action={
                <Button variant="outline" size="sm" onClick={retryVillas}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
            <AdminEmptyState
              icon="villa"
              title="No villas match your filters"
              description="Try a different tab or search term, or add a new villa."
              action={
                canManage ? (
                  <Button variant="primary" size="sm" onClick={openCreate}>
                    Add villa
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : view === "cards" ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((villa) => (
              <Card
                key={villa.id}
                variant="outlined"
                padding="none"
                className="flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] bg-surface-container">
                  {villa.image ? (
                    <Image
                      src={villa.image}
                      alt={villa.name}
                      fill
                      unoptimized={
                        villa.image.startsWith("data:") ||
                        villa.image.startsWith("/api/")
                      }
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover"
                    />
                  ) : null}
                  {villa.badge ? (
                    <span className="type-label-sm absolute top-3 left-3 rounded-xs bg-surface-lowest/95 px-2.5 py-1 uppercase text-primary shadow-soft backdrop-blur-sm">
                      {villa.badge}
                    </span>
                  ) : null}
                  <span className="absolute top-3 right-3">
                    <AdminStatusBadge status={villa.status} />
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="type-title-md text-on-surface">
                        {villa.name}
                      </h3>
                      <p className="type-body-sm mt-0.5 text-on-surface-variant">
                        {villa.tagline}
                      </p>
                    </div>
                    <p className="type-label-md shrink-0 text-primary">
                      {formatNpr(villa.rate)}
                    </p>
                  </div>
                  <p className="type-body-sm mt-3 line-clamp-2 text-on-surface-variant">
                    {villa.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {villa.details.map((detail) => (
                      <span
                        key={detail}
                        className="type-label-sm rounded-xs bg-surface-low px-2 py-1 text-on-surface-variant"
                      >
                        {detail}
                      </span>
                    ))}
                    <span className="type-label-sm rounded-xs bg-surface-low px-2 py-1 text-on-surface-variant">
                      Sleeps {villa.sleeps}
                    </span>
                  </div>
                </div>

                {canManage ? (
                  <div className="flex items-center justify-between gap-3 border-t border-outline-variant/50 px-5 py-3.5">
                    <AdminToggle
                      checked={villa.status === "published"}
                      disabled={updatingId === villa.id}
                      onChange={(checked) =>
                        void setStatus(villa.id, checked ? "published" : "draft")
                      }
                      label="Published"
                      className="items-center"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(villa)}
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
            getRowKey={(villa) => villa.id}
          />
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={draft.id ? "Edit villa" : "Add villa"}
        description="Update the villa details shown on the client site."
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
              form="villa-form"
              variant="primary"
              size="md"
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : draft.id
                  ? "Save changes"
                  : "Create villa"}
            </Button>
          </>
        }
      >
        <form id="villa-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Villa name"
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
              label="Tagline"
              name="tagline"
              placeholder="Wrapped in greenery"
              value={draft.tagline}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  tagline: event.target.value,
                }))
              }
              required
            />
            <InputField
              label="Nightly rate (NPR)"
              name="rate"
              type="number"
              min={0}
              step={500}
              value={draft.rate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  rate: Number(event.target.value) || 0,
                }))
              }
            />
            <InputField
              label="Sleeps"
              name="sleeps"
              type="number"
              min={1}
              value={draft.sleeps}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  sleeps: Number(event.target.value) || 1,
                }))
              }
            />
            <InputField
              label="Badge (optional)"
              name="badge"
              placeholder="Couple's favourite"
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
            <AdminImageUpload
              folder="villas"
              label="Villa image"
              description="Shown on the villa card in the client site."
              value={draft.image}
              onChange={(image) =>
                setDraft((current) => ({ ...current, image }))
              }
              className="sm:col-span-2"
            />
            <TextareaField
              label="Details"
              name="details"
              hint="One detail per line, e.g. “1 Bedroom” or “Garden view”."
              value={draft.details}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  details: event.target.value,
                }))
              }
              className="sm:col-span-2"
            />
          </div>
          <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
            <AdminToggle
              checked={draft.status === "published"}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  status: checked ? "published" : "draft",
                }))
              }
              label="Published on client site"
              description="Draft villas stay in the workspace but are not shown to guests."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
