"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import type { AuthUser } from "@/lib/auth/backend";
import { formatIsoDate } from "@/lib/format";
import {
  permissionGroups,
  roleDefinitions,
  sampleMembers,
} from "@/lib/admin/sample-data";
import type { AdminMember, AdminRole } from "@/lib/admin/types";
import { AdminAvatar } from "./AdminAvatar";
import { AdminDataTable, type AdminColumn } from "./AdminDataTable";
import { AdminIcon } from "./AdminIcon";
import { AdminSearchField } from "./AdminSearchField";
import { AdminStatusBadge } from "./AdminStatusBadge";
import { AdminTabs } from "./AdminTabs";

type TabId = "admins" | "roles" | "permissions";

const roleLabels: Record<AdminRole, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  user: "User",
};

const roleTones: Record<AdminRole, "secondary" | "primary" | "neutral"> = {
  super_admin: "secondary",
  admin: "primary",
  user: "neutral",
};

type PermissionRow = {
  key: string;
  resource: string;
  label: string;
  roles: AdminRole[];
};

export function AdminTeamView({ currentUser }: { currentUser: AuthUser }) {
  const isSuperAdmin = currentUser.roles.includes("super_admin");
  const [activeTab, setActiveTab] = useState<TabId>("admins");
  const [query, setQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState({
    name: "",
    email: "",
    role: "admin" as AdminRole,
  });

  const [members, setMembers] = useState<AdminMember[]>(() => {
    const currentRole: AdminRole = currentUser.roles.includes("super_admin")
      ? "super_admin"
      : "admin";
    const alreadyListed = sampleMembers.some(
      (member) => member.email.toLowerCase() === currentUser.email.toLowerCase(),
    );
    if (alreadyListed) return sampleMembers;
    return [
      {
        id: currentUser.id,
        name: currentUser.displayName,
        email: currentUser.email,
        role: currentRole,
        status: "active",
        lastActive: "Just now",
        joinedAt: currentUser.createdAt,
      },
      ...sampleMembers,
    ];
  });

  const permissionRows = useMemo<PermissionRow[]>(
    () =>
      permissionGroups.flatMap((group) =>
        group.permissions.map((permission) => ({
          ...permission,
          resource: group.resource,
        })),
      ),
    [],
  );

  const filteredMembers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return members;
    return members.filter((member) =>
      `${member.name} ${member.email} ${member.role}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [members, query]);

  function openInvite() {
    if (!isSuperAdmin) {
      toast.error("Only super admins can invite admins.");
      return;
    }
    setInvite({ name: "", email: "", role: "admin" });
    setInviteOpen(true);
  }

  function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invite.name.trim() || !invite.email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.email.trim())) {
      toast.error("Enter a valid email address.");
      return;
    }
    const member: AdminMember = {
      id: `member-${Date.now()}`,
      name: invite.name.trim(),
      email: invite.email.trim().toLowerCase(),
      role: invite.role,
      status: "invited",
      lastActive: "Invitation sent",
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    setMembers((items) => [member, ...items]);
    setInviteOpen(false);
    toast.success(`Invitation prepared for ${member.email} (UI preview).`);
  }

  const memberColumns: AdminColumn<AdminMember>[] = [
    {
      key: "member",
      header: "Member",
      render: (member) => (
        <div className="flex items-center gap-3">
          <AdminAvatar
            name={member.name}
            size="sm"
            tone={member.role === "super_admin" ? "secondary" : "primary"}
          />
          <div className="min-w-0">
            <p className="type-label-md flex items-center gap-2 truncate text-on-surface">
              {member.name}
              {member.email.toLowerCase() ===
              currentUser.email.toLowerCase() ? (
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
      header: "Role",
      render: (member) => (
        <Badge tone={roleTones[member.role]}>{roleLabels[member.role]}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (member) => <AdminStatusBadge status={member.status} />,
    },
    {
      key: "lastActive",
      header: "Last active",
      render: (member) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {member.lastActive}
        </span>
      ),
    },
    {
      key: "joined",
      header: "Joined",
      render: (member) => (
        <span className="type-body-sm whitespace-nowrap text-on-surface-variant">
          {formatIsoDate(member.joinedAt, "d MMM yyyy")}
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
          onClick={() =>
            toast.info(
              `Managing ${member.name} is not connected yet.`,
            )
          }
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
          <p className="type-label-md text-on-surface">{row.label}</p>
          <p className="type-label-sm mt-0.5 uppercase text-outline">
            {row.resource} · {row.key}
          </p>
        </div>
      ),
    },
    ...(["super_admin", "admin", "user"] as AdminRole[]).map((role) => ({
      key: role,
      header: roleLabels[role],
      align: "center" as const,
      render: (row: PermissionRow) =>
        row.roles.includes(role) ? (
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
          { id: "roles", label: "Roles", count: roleDefinitions.length },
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
        {activeTab === "admins" ? (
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
                Invite admin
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

        {activeTab === "roles" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body-sm text-on-surface-variant">
                Roles bundle permissions and are assigned to admin accounts.
              </p>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<AdminIcon name="plus" className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (!isSuperAdmin) {
                    toast.error("Only super admins can create roles.");
                    return;
                  }
                  toast.info("Role editor is not connected yet.");
                }}
              >
                Create role
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {roleDefinitions.map((role) => (
                <Card key={role.id} variant="outlined" padding="md">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="type-title-md text-on-surface">
                        {role.name}
                      </h3>
                      <p className="type-label-sm mt-1 uppercase text-outline">
                        {role.id}
                      </p>
                    </div>
                    <Badge tone={roleTones[role.id]}>
                      {role.memberCount} member
                      {role.memberCount === 1 ? "" : "s"}
                    </Badge>
                  </div>
                  <p className="type-body-sm mt-3 text-on-surface-variant">
                    {role.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
                    <span className="type-label-sm uppercase text-on-surface-variant">
                      {role.permissionCount} permissions
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (!isSuperAdmin) {
                          toast.error("Only super admins can edit roles.");
                          return;
                        }
                        toast.info(`Editing ${role.name} is not connected yet.`);
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : null}

        {activeTab === "permissions" ? (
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
                  toast.info("Permission editor is not connected yet.");
                }}
              >
                Create permission
              </Button>
            </div>
            <AdminDataTable
              columns={permissionColumns}
              rows={permissionRows}
              getRowKey={(row) => row.key}
            />
          </div>
        ) : null}
      </div>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite admin"
        description="Send an invitation to join the admin workspace. This is a UI preview — no email is sent yet."
        width="md"
        footer={
          <>
            <Button
              variant="outline"
              size="md"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="invite-admin-form"
              variant="primary"
              size="md"
            >
              Send invitation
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
          <SelectField
            label="Role"
            name="inviteRole"
            value={invite.role}
            onChange={(event) =>
              setInvite((current) => ({
                ...current,
                role: event.target.value as AdminRole,
              }))
            }
          >
            <option value="admin">Admin</option>
            <option value="user">User</option>
            <option value="super_admin">Super admin</option>
          </SelectField>
        </form>
      </Modal>
    </div>
  );
}
