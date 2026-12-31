"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import type { AuthUser } from "@/lib/auth/backend";
import { hasPermission } from "@/lib/auth/permissions";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type {
  AdminUserRecord,
  PermissionCatalogEntry,
  PermissionRecord,
  RoleRecord,
} from "@/lib/admin/types";
import { formatIsoDate } from "@/lib/format";
import { AdminAvatar } from "./AdminAvatar";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminEmptyState } from "./AdminEmptyState";
import { AdminIcon } from "./AdminIcon";
import { AdminSearchField } from "./AdminSearchField";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";

type TabId = "admins" | "roles" | "permissions";

const knownRoleLabels: Record<string, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  user: "User",
};

const roleTones: Record<string, "secondary" | "primary" | "neutral"> = {
  super_admin: "secondary",
  admin: "primary",
  user: "neutral",
};

function roleLabel(role: string): string {
  return (
    knownRoleLabels[role] ??
    role
      .split("_")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

function roleTone(role: string): "secondary" | "primary" | "neutral" {
  return roleTones[role] ?? "neutral";
}

type PermissionRow = {
  id: string;
  key: string;
  description: string;
  label: string;
  group: string;
  supported: boolean;
  roleKeys: string[];
};

type InviteDraft = {
  name: string;
  email: string;
  password: string;
  role: string;
};

type RoleDraft = {
  id?: string;
  name: string;
  description: string;
  permissionIds: string[];
};

const emptyInvite: InviteDraft = {
  name: "",
  email: "",
  password: "",
  role: "admin",
};

export function AdminTeamView({ currentUser }: { currentUser: AuthUser }) {
  const canManageTeam = hasPermission(currentUser, "team.manage");
  const [activeTab, setActiveTab] = useState<TabId>("admins");
  const [query, setQuery] = useState("");

  const [members, setMembers] = useState<AdminUserRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [catalog, setCatalog] = useState<PermissionCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState<InviteDraft>(emptyInvite);
  const [savingInvite, setSavingInvite] = useState(false);

  const [manageOpen, setManageOpen] = useState(false);
  const [managedMember, setManagedMember] = useState<AdminUserRecord | null>(
    null,
  );
  const [managedRoleIds, setManagedRoleIds] = useState<string[]>([]);
  const [savingRoles, setSavingRoles] = useState(false);

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleDraft, setRoleDraft] = useState<RoleDraft>({
    name: "",
    description: "",
    permissionIds: [],
  });
  const [savingRole, setSavingRole] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoleRecord | null>(null);
  const [deletingRole, setDeletingRole] = useState(false);

  const [permissionModalOpen, setPermissionModalOpen] = useState(false);
  const [permissionDraft, setPermissionDraft] = useState({
    key: "",
    description: "",
  });
  const [savingPermission, setSavingPermission] = useState(false);

  async function loadTeam() {
    try {
      const [usersData, rolesData, permissionsData, catalogData] =
        await Promise.all([
          adminFetch<AdminUserRecord[]>("team/admins"),
          adminFetch<RoleRecord[]>("team/roles"),
          adminFetch<PermissionRecord[]>("team/permissions"),
          adminFetch<PermissionCatalogEntry[]>("team/permissions/catalog"),
        ]);
      setMembers(usersData);
      setRoles(rolesData);
      setPermissions(permissionsData);
      setCatalog(catalogData);
    } catch (error) {
      const message = getAdminErrorMessage(error, "Could not load the team.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch<AdminUserRecord[]>("team/admins"),
      adminFetch<RoleRecord[]>("team/roles"),
      adminFetch<PermissionRecord[]>("team/permissions"),
      adminFetch<PermissionCatalogEntry[]>("team/permissions/catalog"),
    ])
      .then(([usersData, rolesData, permissionsData, catalogData]) => {
        if (!active) return;
        setMembers(usersData);
        setRoles(rolesData);
        setPermissions(permissionsData);
        setCatalog(catalogData);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getAdminErrorMessage(error, "Could not load the team.");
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

  const catalogByKey = useMemo(
    () => new Map(catalog.map((entry) => [entry.key, entry])),
    [catalog],
  );

  const availableCatalogEntries = useMemo(
    () =>
      catalog.filter(
        (entry) => !permissions.some((permission) => permission.key === entry.key),
      ),
    [catalog, permissions],
  );

  const permissionRows = useMemo<PermissionRow[]>(
    () =>
      permissions.map((permission) => {
        const catalogEntry = catalogByKey.get(permission.key);
        return {
          id: permission.id,
          key: permission.key,
          description:
            permission.description || catalogEntry?.description || "",
          label: catalogEntry?.label ?? "Unsupported permission",
          group: catalogEntry?.group ?? "Not enforced",
          supported: Boolean(catalogEntry),
          roleKeys: roles
            .filter((role) =>
              role.permissions.some((item) => item.id === permission.id),
            )
            .map((role) => role.name),
        };
      }),
    [permissions, roles, catalogByKey],
  );

  const filteredMembers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return members;
    return members.filter((member) =>
      `${member.displayName} ${member.email} ${member.roles.join(" ")}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [members, query]);

  const defaultRoleName = useMemo(() => {
    if (roles.some((role) => role.name === "admin")) return "admin";
    return roles[0]?.name ?? "admin";
  }, [roles]);

  function openInvite() {
    if (!canManageTeam) {
      toast.error("You do not have permission to manage team members.");
      return;
    }
    setInvite({ ...emptyInvite, role: defaultRoleName });
    setInviteOpen(true);
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invite.name.trim() || !invite.email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.email.trim())) {
      toast.error("Enter a valid email address.");
      return;
    }
    if (invite.password.length < 10) {
      toast.error("Password must be at least 10 characters.");
      return;
    }
    const role = roles.find((item) => item.name === invite.role);
    if (!role) {
      toast.error("Choose a role for the new admin.");
      return;
    }

    setSavingInvite(true);
    try {
      await adminFetch("team/admins", {
        method: "POST",
        body: JSON.stringify({
          email: invite.email.trim(),
          password: invite.password,
          displayName: invite.name.trim(),
          roleIds: [role.id],
        }),
      });
      setInviteOpen(false);
      setInvite(emptyInvite);
      toast.success(`Admin ${invite.email.trim()} created.`);
      await loadTeam();
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not create the admin account."),
      );
    } finally {
      setSavingInvite(false);
    }
  }

  function openManage(member: AdminUserRecord) {
    if (!canManageTeam) {
      toast.error("You do not have permission to change admin roles.");
      return;
    }
    const roleIds = roles
      .filter((role) => member.roles.includes(role.name))
      .map((role) => role.id);
    setManagedMember(member);
    setManagedRoleIds(roleIds);
    setManageOpen(true);
  }

  async function saveManagedRoles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!managedMember) return;
    if (managedRoleIds.length === 0) {
      toast.error("Assign at least one role.");
      return;
    }
    setSavingRoles(true);
    try {
      await adminFetch(`team/admins/${managedMember.id}/roles`, {
        method: "PATCH",
        body: JSON.stringify({ roleIds: managedRoleIds }),
      });
      setManageOpen(false);
      toast.success(`Roles updated for ${managedMember.displayName}.`);
      await loadTeam();
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not update the member roles."),
      );
    } finally {
      setSavingRoles(false);
    }
  }

  function openCreateRole() {
    if (!canManageTeam) {
      toast.error("You do not have permission to create roles.");
      return;
    }
    setRoleDraft({ name: "", description: "", permissionIds: [] });
    setRoleModalOpen(true);
  }

  const editingRole = roleDraft.id
    ? roles.find((role) => role.id === roleDraft.id) ?? null
    : null;
  const editingSystemRole = Boolean(editingRole?.isSystem);

  function openEditRole(role: RoleRecord) {
    if (!canManageTeam) {
      toast.error("You do not have permission to edit roles.");
      return;
    }
    setRoleDraft({
      id: role.id,
      name: role.name,
      description: role.description ?? "",
      permissionIds: role.permissions.map((permission) => permission.id),
    });
    setRoleModalOpen(true);
  }

  async function saveRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const roleName = roleDraft.name.trim();
    if (!roleDraft.id || (!editingSystemRole && roleName !== editingRole?.name)) {
      if (!/^[a-z][a-z0-9_]*$/.test(roleName)) {
        toast.error(
          "Role name must start with a lowercase letter and use only lowercase letters, numbers, or underscores (for example, journal_manager).",
        );
        return;
      }
    }
    setSavingRole(true);
    try {
      if (roleDraft.id) {
        await adminFetch(`team/roles/${roleDraft.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            ...(editingSystemRole ? {} : { name: roleName }),
            description: roleDraft.description.trim(),
            permissionIds: roleDraft.permissionIds,
          }),
        });
        toast.success("Role updated.");
      } else {
        await adminFetch("team/roles", {
          method: "POST",
          body: JSON.stringify({
            name: roleName,
            description: roleDraft.description.trim() || undefined,
            permissionIds: roleDraft.permissionIds,
          }),
        });
        toast.success("Role created.");
      }
      setRoleModalOpen(false);
      await loadTeam();
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not save the role."));
    } finally {
      setSavingRole(false);
    }
  }

  async function deleteRole() {
    if (!deleteTarget) return;
    setDeletingRole(true);
    try {
      await adminFetch(`team/roles/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(`Role ${roleLabel(deleteTarget.name)} deleted.`);
      setDeleteTarget(null);
      if (roleDraft.id === deleteTarget.id) setRoleModalOpen(false);
      await loadTeam();
    } catch (error) {
      toast.error(getAdminErrorMessage(error, "Could not delete the role."));
    } finally {
      setDeletingRole(false);
    }
  }

  async function savePermission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const key = permissionDraft.key.trim();
    if (!key || !catalogByKey.has(key)) {
      toast.error("Choose a supported permission from the catalog.");
      return;
    }
    setSavingPermission(true);
    try {
      await adminFetch("team/permissions", {
        method: "POST",
        body: JSON.stringify({ key }),
      });
      setPermissionModalOpen(false);
      setPermissionDraft({ key: "", description: "" });
      toast.success("Permission created.");
      await loadTeam();
    } catch (error) {
      toast.error(
        getAdminErrorMessage(error, "Could not create the permission."),
      );
    } finally {
      setSavingPermission(false);
    }
  }

  function toggleRolePermission(permissionId: string) {
    setRoleDraft((current) => ({
      ...current,
      permissionIds: current.permissionIds.includes(permissionId)
        ? current.permissionIds.filter((id) => id !== permissionId)
        : [...current.permissionIds, permissionId],
    }));
  }

  function toggleManagedRole(roleId: string) {
    setManagedRoleIds((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );
  }

  const memberColumns: AdminColumn<AdminUserRecord>[] = [
    {
      key: "member",
      header: "Member",
      render: (member) => (
        <div className="flex items-center gap-3">
          <AdminAvatar
            name={member.displayName}
            size="sm"
            tone={member.roles.includes("super_admin") ? "secondary" : "primary"}
          />
          <div className="min-w-0">
            <p className="type-label-md flex items-center gap-2 truncate text-on-surface">
              {member.displayName}
              {member.email.toLowerCase() === currentUser.email.toLowerCase() ? (
                <Badge tone="neutral">You</Badge>
              ) : null}
            </p>
            <p className="type-body-sm truncate text-on-surface-variant">
              {member.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Roles",
      render: (member) => (
        <div className="flex flex-wrap gap-1.5">
          {member.roles.length === 0 ? (
            <Badge tone="neutral">No role</Badge>
          ) : (
            member.roles.map((role) => (
              <Badge key={role} tone={roleTone(role)}>
                {roleLabel(role)}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (member) => (
        <AdminStatusBadge status={member.isActive ? "active" : "suspended"} />
      ),
    },
    {
      key: "permissions",
      header: "Permissions",
      render: (member) =>
        member.roles.includes("super_admin") ? (
          <span className="type-body-sm text-on-surface-variant">All</span>
        ) : (
          <span className="type-body-sm text-on-surface-variant">
            {member.permissions.length}
          </span>
        ),
    },
    {
      key: "joined",
      header: "Joined",
      render: (member) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {formatIsoDate(member.createdAt, "d MMM yyyy")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (member) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => openManage(member)}
          iconLeft={<AdminIcon name="edit" className="h-3.5 w-3.5" />}
        >
          Manage
        </Button>
      ),
    },
  ];

  const permissionColumns: AdminColumn<PermissionRow>[] = [
    {
      key: "permission",
      header: "Permission",
      render: (row) => (
        <div className="min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2">
            <p className="type-label-md text-on-surface">{row.label}</p>
            {row.supported ? (
              <Badge tone="primary">Enforced</Badge>
            ) : (
              <Badge tone="danger">Not enforced</Badge>
            )}
          </div>
          <p className="type-label-sm mt-0.5 font-mono text-outline">
            {row.key}
          </p>
          <p className="type-body-sm mt-1 text-on-surface-variant">
            {row.group} · {row.description}
          </p>
        </div>
      ),
    },
    ...roles.map((role) => ({
      key: role.id,
      header: roleLabel(role.name),
      align: "center" as const,
      render: (row: PermissionRow) =>
        row.roleKeys.includes(role.name) ? (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
            <AdminIcon name="check" className="h-3.5 w-3.5" />
          </span>
        ) : (
          <span className="type-body-sm text-outline">—</span>
        ),
    })),
  ];

  return (
    <div className="space-y-5">
      {!canManageTeam ? (
        <div className="rounded-xs border border-secondary/30 bg-secondary/10 px-4 py-3">
          <p className="type-body-sm text-on-surface">
            Your account can view the team, but changing admins, roles or permissions requires the team.manage permission.
          </p>
        </div>
      ) : null}

      <AdminTabs
        tabs={[
          { id: "admins", label: "Admins", count: members.length },
          { id: "roles", label: "Roles", count: roles.length },
          {
            id: "permissions",
            label: "Permissions",
            count: permissionRows.length,
          },
        ]}
        value={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
        ariaLabel="Team management sections"
      />

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xs border border-outline-variant/60 bg-surface-lowest px-6 py-16 text-on-surface-variant">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
            <span className="type-body-sm">Loading team…</span>
          </div>
        ) : loadError ? (
          <div className="rounded-xs border border-outline-variant/60 bg-surface-lowest">
            <AdminEmptyState
              icon="team"
              title="Could not load the team"
              description={loadError}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLoading(true);
                    setLoadError(null);
                    void loadTeam();
                  }}
                >
                  Try again
                </Button>
              }
            />
          </div>
        ) : null}

        {!loading && !loadError && activeTab === "admins" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <AdminSearchField
                value={query}
                onChange={setQuery}
                placeholder="Search admins…"
                className="w-full sm:w-72"
              />
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={openInvite}
              >
                Add admin
              </Button>
            </div>
            <AdminDataTable
              columns={memberColumns}
              rows={filteredMembers}
              getRowKey={(member) => member.id}
              emptyTitle="No admins match your search"
              emptyDescription="Try a different name, email or role."
              emptyIcon="team"
            />
          </div>
        ) : null}

        {!loading && !loadError && activeTab === "roles" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Roles bundle permissions and are assigned to admin accounts. Use
                lowercase names with underscores, e.g. journal_manager.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={openCreateRole}
              >
                Create role
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {roles.map((role) => {
                const memberCount = members.filter((member) =>
                  member.roles.includes(role.name),
                ).length;
                return (
                  <Card key={role.id} variant="outlined" padding="md">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="type-title-md text-on-surface">
                          {roleLabel(role.name)}
                        </h3>
                        <p className="type-label-sm mt-1 uppercase text-outline">
                          {role.name}
                        </p>
                      </div>
                      <Badge tone={roleTone(role.name)}>
                        {memberCount} member
                        {memberCount === 1 ? "" : "s"}
                      </Badge>
                    </div>
                    <p className="type-body-sm mt-3 text-on-surface-variant">
                      {role.description || "Custom workspace role."}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/50 pt-4">
                      <span className="type-label-sm uppercase text-on-surface-variant">
                        {role.permissions.length} permissions
                        {role.isSystem ? " · System role" : ""}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!canManageTeam}
                          onClick={() => openEditRole(role)}
                        >
                          Edit
                        </Button>
                        {!role.isSystem ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!canManageTeam}
                            onClick={() => setDeleteTarget(role)}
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
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        ) : null}

        {!loading && !loadError && activeTab === "permissions" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Supported permissions are enforced by the backend. Create new
                ones from the catalog so access is predictable.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (!canManageTeam) {
                    toast.error(
                      "You do not have permission to create permissions.",
                    );
                    return;
                  }
                  setPermissionDraft({
                    key: availableCatalogEntries[0]?.key ?? "",
                    description: "",
                  });
                  setPermissionModalOpen(true);
                }}
              >
                Create permission
              </Button>
            </div>
            <AdminDataTable
              columns={permissionColumns}
              rows={permissionRows}
              getRowKey={(row) => row.id}
              emptyTitle="No permissions yet"
              emptyDescription="Create permissions to grant granular access."
              emptyIcon="shield"
            />
          </div>
        ) : null}
      </div>

      <Modal
        open={inviteOpen}
        onClose={() => {
          if (!savingInvite) setInviteOpen(false);
        }}
        title="Add admin"
        description="Create an admin account and assign a role. Share the password securely with the new team member."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingInvite}
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="invite-admin-form"
              variant="primary"
              size="md"
              disabled={savingInvite}
            >
              {savingInvite ? "Creating…" : "Create admin"}
            </Button>
          </>
        }
      >
        <form
          id="invite-admin-form"
          onSubmit={handleInvite}
          className="space-y-4"
          noValidate
        >
          <InputField
            label="Full name"
            name="inviteName"
            placeholder="New admin name"
            value={invite.name}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            required
          />
          <InputField
            label="Email address"
            name="inviteEmail"
            type="email"
            placeholder="admin@example.com"
            value={invite.email}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                email: event.target.value,
              }))
            }
            required
          />
          <InputField
            label="Temporary password"
            name="invitePassword"
            type="password"
            placeholder="At least 10 characters"
            hint="The admin can use this password to sign in immediately."
            value={invite.password}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                password: event.target.value,
              }))
            }
            required
          />
          <SelectField
            label="Role"
            name="inviteRole"
            value={invite.role}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                role: event.target.value,
              }))
            }
          >
            {roles.map((role) => (
              <option key={role.id} value={role.name}>
                {roleLabel(role.name)}
              </option>
            ))}
          </SelectField>
        </form>
      </Modal>

      <Modal
        open={manageOpen}
        onClose={() => {
          if (!savingRoles) setManageOpen(false);
        }}
        title={
          managedMember
            ? `Manage roles — ${managedMember.displayName}`
            : "Manage roles"
        }
        description="Choose which roles this member should have."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingRoles}
              onClick={() => setManageOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="manage-roles-form"
              variant="primary"
              size="md"
              disabled={savingRoles}
            >
              {savingRoles ? "Saving…" : "Save roles"}
            </Button>
          </>
        }
      >
        <form
          id="manage-roles-form"
          onSubmit={saveManagedRoles}
          className="space-y-3"
        >
          {roles.map((role) => (
            <label
              key={role.id}
              className="flex cursor-pointer items-start gap-3 rounded-xs border border-outline-variant/60 bg-surface-low px-4 py-3"
            >
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[var(--primary)]"
                checked={managedRoleIds.includes(role.id)}
                onChange={() => toggleManagedRole(role.id)}
              />
              <span className="min-w-0">
                <span className="type-label-md block text-on-surface">
                  {roleLabel(role.name)}
                </span>
                <span className="type-body-sm block text-on-surface-variant">
                  {role.description || `${role.permissions.length} permissions`}
                </span>
              </span>
            </label>
          ))}
        </form>
      </Modal>

      <Modal
        open={roleModalOpen}
        onClose={() => {
          if (!savingRole) setRoleModalOpen(false);
        }}
        title={roleDraft.id ? `Edit ${roleLabel(roleDraft.name)}` : "Create role"}
        description={
          roleDraft.id
            ? "Update the role name, description and permissions."
            : "Define a new role and choose its permissions."
        }
        width="md"
        footer={
          <>
            {roleDraft.id && editingRole && !editingSystemRole && canManageTeam ? (
              <Button
                variant="ghost"
                size="md"
                disabled={savingRole}
                onClick={() => setDeleteTarget(editingRole)}
                iconLeft={<AdminIcon name="trash" className="h-3.5 w-3.5" />}
              >
                Delete role
              </Button>
            ) : null}
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="outline"
                size="md"
                disabled={savingRole}
                onClick={() => setRoleModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="role-form"
                variant="primary"
                size="md"
                disabled={savingRole}
              >
                {savingRole
                  ? "Saving…"
                  : roleDraft.id
                    ? "Save role"
                    : "Create role"}
              </Button>
            </div>
          </>
        }
      >
        <form id="role-form" onSubmit={saveRole} className="space-y-4" noValidate>
          <InputField
            label="Role name"
            name="roleName"
            placeholder="journal_manager"
            hint={
              editingSystemRole
                ? "System roles cannot be renamed."
                : "Use lowercase letters, numbers and underscores, starting with a letter. Spaces and hyphens are not allowed. Example: journal_manager"
            }
            value={roleDraft.name}
            disabled={editingSystemRole}
            onChange={(event) =>
              setRoleDraft((current) => ({
                ...current,
                name: event.target.value.toLowerCase(),
              }))
            }
            required
          />
          {!editingSystemRole && roleDraft.name.trim() ? (
            <p className="type-body-sm text-on-surface-variant">
              Display label:{" "}
              <span className="text-on-surface">
                {roleLabel(roleDraft.name.trim())}
              </span>
            </p>
          ) : null}
          <InputField
            label="Description (optional)"
            name="roleDescription"
            placeholder="What this role is responsible for"
            value={roleDraft.description}
            onChange={(event) =>
              setRoleDraft((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
          />
          <div>
            <p className="type-label-md mb-2 uppercase text-on-surface-variant">
              Permissions
            </p>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {permissions.map((permission) => (
                <label
                  key={permission.id}
                  className="flex cursor-pointer items-start gap-3 rounded-xs border border-outline-variant/60 bg-surface-low px-4 py-2.5"
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[var(--primary)]"
                    checked={roleDraft.permissionIds.includes(permission.id)}
                    onChange={() => toggleRolePermission(permission.id)}
                  />
                  <span className="min-w-0">
                    <span className="type-label-md block text-on-surface">
                      {catalogByKey.get(permission.key)?.label ??
                        permission.key}
                    </span>
                    <span className="type-label-sm block font-mono text-outline">
                      {permission.key}
                    </span>
                    <span className="type-body-sm block text-on-surface-variant">
                      {catalogByKey.get(permission.key)?.description ??
                        permission.description ??
                        "Not in the supported permission catalog."}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deletingRole) setDeleteTarget(null);
        }}
        title={
          deleteTarget
            ? `Delete ${roleLabel(deleteTarget.name)}?`
            : "Delete role"
        }
        description={
          deleteTarget
            ? `This permanently removes the "${deleteTarget.name}" role and its permission assignments. Roles still assigned to users must be unassigned first.`
            : undefined
        }
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={deletingRole}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={deletingRole}
              onClick={() => void deleteRole()}
              iconLeft={<AdminIcon name="trash" className="h-3.5 w-3.5" />}
            >
              {deletingRole ? "Deleting…" : "Delete role"}
            </Button>
          </>
        }
      >
        <p className="type-body-sm text-on-surface-variant">
          The built-in system roles (Super admin, Admin and User) cannot be
          deleted.
        </p>
      </Modal>

      <Modal
        open={permissionModalOpen}
        onClose={() => {
          if (!savingPermission) setPermissionModalOpen(false);
        }}
        title="Create permission"
        description="Choose from the supported permission catalog. Only catalog permissions are enforced by the backend and admin pages."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              disabled={savingPermission}
              onClick={() => setPermissionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="permission-form"
              variant="primary"
              size="md"
              disabled={
                savingPermission ||
                availableCatalogEntries.length === 0 ||
                !permissionDraft.key
              }
            >
              {savingPermission ? "Creating…" : "Create permission"}
            </Button>
          </>
        }
      >
        <form
          id="permission-form"
          onSubmit={savePermission}
          className="space-y-4"
          noValidate
        >
          {availableCatalogEntries.length === 0 ? (
            <div className="rounded-xs border border-outline-variant/60 bg-surface-low px-4 py-3">
              <p className="type-body-sm text-on-surface">
                Every supported permission already exists and is available in
                the roles editor.
              </p>
            </div>
          ) : (
            <>
              <SelectField
                label="Supported permission"
                name="permissionKey"
                value={permissionDraft.key}
                onChange={(event) =>
                  setPermissionDraft({
                    key: event.target.value,
                    description: "",
                  })
                }
                hint="Use the description below to confirm what this permission unlocks."
              >
                {availableCatalogEntries.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.group} · {entry.label} ({entry.key})
                  </option>
                ))}
              </SelectField>
              {permissionDraft.key ? (
                <div className="rounded-xs border border-outline-variant/60 bg-surface-low p-4">
                  <p className="type-label-md text-on-surface">
                    {catalogByKey.get(permissionDraft.key)?.label}
                  </p>
                  <p className="type-label-sm mt-1 font-mono text-outline">
                    {permissionDraft.key}
                  </p>
                  <p className="type-body-sm mt-2 text-on-surface-variant">
                    {catalogByKey.get(permissionDraft.key)?.description}
                  </p>
                </div>
              ) : null}
            </>
          )}
        </form>
      </Modal>
    </div>
  );
}
