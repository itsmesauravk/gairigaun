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
import { TextareaField } from "@/components/ui/TextareaField";
import type { AuthUser } from "@/lib/auth/backend";
import { adminFetch, getAdminErrorMessage } from "@/lib/admin/api";
import type {
  AdminUserRecord,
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
  const isSuperAdmin = currentUser.roles.includes("super_admin");
  const [activeTab, setActiveTab] = useState<TabId>("admins");
  const [query, setQuery] = useState("");

  const [members, setMembers] = useState<AdminUserRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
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

  const [permissionModalOpen, setPermissionModalOpen] = useState(false);
  const [permissionDraft, setPermissionDraft] = useState({
    key: "",
    description: "",
  });
  const [savingPermission, setSavingPermission] = useState(false);

  async function loadTeam() {
    try {
      const [usersData, rolesData, permissionsData] = await Promise.all([
        adminFetch<AdminUserRecord[]>("team/admins"),
        adminFetch<RoleRecord[]>("team/roles"),
        adminFetch<PermissionRecord[]>("team/permissions"),
      ]);
      setMembers(usersData);
      setRoles(rolesData);
      setPermissions(permissionsData);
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
    ])
      .then(([usersData, rolesData, permissionsData]) => {
        if (!active) return;
        setMembers(usersData);
        setRoles(rolesData);
        setPermissions(permissionsData);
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

  const permissionRows = useMemo<PermissionRow[]>(
    () =>
      permissions.map((permission) => ({
        id: permission.id,
        key: permission.key,
        description: permission.description ?? "",
        roleKeys: roles
          .filter((role) =>
            role.permissions.some((item) => item.id === permission.id),
          )
          .map((role) => role.name),
      })),
    [permissions, roles],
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
    if (!isSuperAdmin) {
      toast.error("Only super admins can invite admins.");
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
    if (!isSuperAdmin) {
      toast.error("Only super admins can change admin roles.");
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
    if (!isSuperAdmin) {
      toast.error("Only super admins can create roles.");
      return;
    }
    setRoleDraft({ name: "", description: "", permissionIds: [] });
    setRoleModalOpen(true);
  }

  function openEditRole(role: RoleRecord) {
    if (!isSuperAdmin) {
      toast.error("Only super admins can edit roles.");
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
    if (!roleDraft.id) {
      if (!/^[a-z][a-z0-9_]*$/.test(roleDraft.name.trim())) {
        toast.error(
          "Role name must start with a letter and use lowercase letters, numbers, or underscores.",
        );
        return;
      }
    }
    setSavingRole(true);
    try {
      if (roleDraft.id) {
        await adminFetch(`team/roles/${roleDraft.id}/permissions`, {
          method: "PATCH",
          body: JSON.stringify({ permissionIds: roleDraft.permissionIds }),
        });
        toast.success("Role permissions updated.");
      } else {
        await adminFetch("team/roles", {
          method: "POST",
          body: JSON.stringify({
            name: roleDraft.name.trim(),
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

  async function savePermission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/.test(permissionDraft.key.trim())) {
      toast.error(
        "Permission key must use resource.action format (e.g. reservations.create).",
      );
      return;
    }
    setSavingPermission(true);
    try {
      await adminFetch("team/permissions", {
        method: "POST",
        body: JSON.stringify({
          key: permissionDraft.key.trim(),
          description: permissionDraft.description.trim() || undefined,
        }),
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
        <div>
          <p className="type-label-md text-on-surface">{row.description || row.key}</p>
          <p className="type-label-sm mt-0.5 uppercase text-outline">
            {row.key}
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
      {!isSuperAdmin ? (
        <div className="rounded-xs border border-secondary/30 bg-secondary/10 px-4 py-3">
          <p className="type-body-sm text-on-surface">
            Some team and role actions are restricted to super admins.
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
                Roles bundle permissions and are assigned to admin accounts.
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
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
                      <span className="type-label-sm uppercase text-on-surface-variant">
                        {role.permissions.length} permissions
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditRole(role)}
                      >
                        Edit
                      </Button>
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
                Permission matrix across the workspace roles.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (!isSuperAdmin) {
                    toast.error("Only super admins can create permissions.");
                    return;
                  }
                  setPermissionDraft({ key: "", description: "" });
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
            ? "Select the permissions this role should grant."
            : "Define a new role and choose its permissions."
        }
        width="md"
        footer={
          <>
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
                  ? "Save permissions"
                  : "Create role"}
            </Button>
          </>
        }
      >
        <form id="role-form" onSubmit={saveRole} className="space-y-4" noValidate>
          {!roleDraft.id ? (
            <>
              <InputField
                label="Role name"
                name="roleName"
                placeholder="reservations_manager"
                hint="Lowercase letters, numbers and underscores only."
                value={roleDraft.name}
                onChange={(event) =>
                  setRoleDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                required
              />
              <InputField
                label="Description (optional)"
                name="roleDescription"
                value={roleDraft.description}
                onChange={(event) =>
                  setRoleDraft((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </>
          ) : null}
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
                      {permission.key}
                    </span>
                    {permission.description ? (
                      <span className="type-body-sm block text-on-surface-variant">
                        {permission.description}
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={permissionModalOpen}
        onClose={() => {
          if (!savingPermission) setPermissionModalOpen(false);
        }}
        title="Create permission"
        description="Permissions use resource.action format and can be granted to roles."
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
              disabled={savingPermission}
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
          <InputField
            label="Permission key"
            name="permissionKey"
            placeholder="reservations.create"
            value={permissionDraft.key}
            onChange={(event) =>
              setPermissionDraft((current) => ({
                ...current,
                key: event.target.value,
              }))
            }
            required
          />
          <TextareaField
            label="Description (optional)"
            name="permissionDescription"
            value={permissionDraft.description}
            onChange={(event) =>
              setPermissionDraft((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
          />
        </form>
      </Modal>
    </div>
  );
}
