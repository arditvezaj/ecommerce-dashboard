"use client";

import {
  CheckCircle2,
  CircleOff,
  KeyRound,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip, SectionPanel } from "@/components/shared/section-panel";
import { RoleForm } from "@/features/roles/components/role-form";
import { useRoles, useRoleMutations } from "@/features/roles/hooks/use-roles";
import { useUserMutations, useUsers } from "@/features/users/hooks/use-users";
import { useI18n } from "@/i18n/i18n-provider";
import { countPermissions, normalizePermissionMap, resolveUserPermissions } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { Role, User } from "@/types/domain";
import {
  MODULE_KEYS,
  MODULE_LABELS,
  PERMISSION_ACTIONS,
  type ModuleKey,
  type PermissionAction,
  type PermissionOverride,
} from "@/types/permissions";

const formatAction = (action: PermissionAction) => action.replace(/-/g, " ");

function getRoleGrant(
  user: User,
  roles: readonly Role[],
  moduleKey: ModuleKey,
  action: PermissionAction,
) {
  const role = roles.find((item) => item.id === user.roleId);
  return normalizePermissionMap(role?.permissions)[moduleKey].includes(action);
}

function getOverride(
  user: User,
  moduleKey: ModuleKey,
  action: PermissionAction,
) {
  return user.customPermissions.find(
    (item) => item.module === moduleKey && item.action === action,
  );
}

function getEffectiveAccess(
  user: User,
  roles: readonly Role[],
  moduleKey: ModuleKey,
  action: PermissionAction,
) {
  const override = getOverride(user, moduleKey, action);

  if (override) {
    return override.effect === "allow";
  }

  return getRoleGrant(user, roles, moduleKey, action);
}

export function PermissionsPage() {
  const rolesQuery = useRoles();
  const usersQuery = useUsers({
    page: 1,
    pageSize: 100,
    search: "",
    roleId: "all",
    accountStatus: "all",
  });
  const roleMutations = useRoleMutations();
  const userMutations = useUserMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();
  const [editingRole, setEditingRole] = useState<Role | undefined>();
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [deleteRole, setDeleteRole] = useState<Role | undefined>();
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedModule, setSelectedModule] = useState<ModuleKey>("dashboard");
  const selectedUser =
    usersQuery.data?.data.find((user) => user.id === selectedUserId) ??
    usersQuery.data?.data[0];
  const selectedRole = rolesQuery.data?.find((role) => role.id === selectedUser?.roleId);
  const selectedUserPermissions =
    selectedUser && rolesQuery.data
      ? resolveUserPermissions(selectedUser, rolesQuery.data)
      : undefined;
  const selectedUserPermissionCount = selectedUserPermissions
    ? countPermissions(selectedUserPermissions)
    : 0;
  const selectedModuleOverrides =
    selectedUser?.customPermissions.filter((item) => item.module === selectedModule) ?? [];
  const selectedModuleHasAccess =
    selectedUser && rolesQuery.data
      ? PERMISSION_ACTIONS.some((action) =>
          getEffectiveAccess(selectedUser, rolesQuery.data, selectedModule, action),
        )
      : false;

  const roleColumns = useMemo<readonly DataTableColumn<Role, string>[]>(
    () => [
      {
        id: "name",
        header: "Role",
        cell: (role) => (
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium">{role.name}</p>
              {role.system ? <Badge tone="info">system</Badge> : null}
            </div>
            <p className="text-xs text-muted-foreground">{role.description}</p>
          </div>
        ),
      },
      {
        id: "permissions",
        header: "Permissions",
        cell: (role) => countPermissions(role.permissions),
      },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (role) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="roles" action="update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingRole(role);
                  setRoleDialogOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="roles" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 disabled:bg-muted/50 disabled:text-muted-foreground dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-950"
                disabled={role.system}
                onClick={() => setDeleteRole(role)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    [],
  );

  const updateOverrides = (user: User, overrides: PermissionOverride[]) => {
    userMutations.updateOverrides.mutate(
      { userId: user.id, customPermissions: overrides },
      {
        onSuccess: () => pushToast({ tone: "success", title: "User permissions updated" }),
      },
    );
  };

  const setUserPermission = (
    user: User,
    moduleKey: ModuleKey,
    action: PermissionAction,
    enabled: boolean,
  ) => {
    if (!rolesQuery.data) {
      return;
    }

    const roleGrantsAccess = getRoleGrant(user, rolesQuery.data, moduleKey, action);
    const remaining = user.customPermissions.filter(
      (item) => !(item.module === moduleKey && item.action === action),
    );
    const nextOverrides =
      enabled === roleGrantsAccess
        ? remaining
        : [...remaining, { module: moduleKey, action, effect: enabled ? "allow" : "deny" } satisfies PermissionOverride];

    updateOverrides(user, nextOverrides);
  };

  const resetUserPermission = (
    user: User,
    moduleKey: ModuleKey,
    action: PermissionAction,
  ) => {
    updateOverrides(
      user,
      user.customPermissions.filter(
        (item) => !(item.module === moduleKey && item.action === action),
      ),
    );
  };

  const resetModulePermissions = (user: User, moduleKey: ModuleKey) => {
    updateOverrides(
      user,
      user.customPermissions.filter((item) => item.module !== moduleKey),
    );
  };

  const removeModuleAccess = (user: User, moduleKey: ModuleKey) => {
    if (!rolesQuery.data) {
      return;
    }

    const remaining = user.customPermissions.filter((item) => item.module !== moduleKey);
    const deniedRoleActions = PERMISSION_ACTIONS.filter((action) =>
      getRoleGrant(user, rolesQuery.data, moduleKey, action),
    ).map(
      (action) =>
        ({
          module: moduleKey,
          action,
          effect: "deny",
        }) satisfies PermissionOverride,
    );

    updateOverrides(user, [...remaining, ...deniedRoleActions]);
  };

  const giveModuleAccess = (user: User, moduleKey: ModuleKey) => {
    if (!rolesQuery.data) {
      return;
    }

    const remaining = user.customPermissions.filter((item) => item.module !== moduleKey);
    const allowedBlockedActions = PERMISSION_ACTIONS.filter(
      (action) => !getRoleGrant(user, rolesQuery.data, moduleKey, action),
    ).map(
      (action) =>
        ({
          module: moduleKey,
          action,
          effect: "allow",
        }) satisfies PermissionOverride,
    );

    updateOverrides(user, [...remaining, ...allowedBlockedActions]);
  };

  return (
    <RouteGuard module="permissions" action="view">
      <PageHeader
        title="Permission Management"
        description="Create roles, assign actions by module, and tune access for individual users."
        actions={
          <PermissionGate module="roles" action="create">
            <Button
              type="button"
              onClick={() => {
                setEditingRole(undefined);
                setRoleDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New role
            </Button>
          </PermissionGate>
        }
      />
      <div className="space-y-6 p-4 sm:p-6">
        <SectionPanel
          title="Roles"
          description="Reusable permission bundles that decide which modules and actions a person can reach."
          icon={ShieldCheck}
          tone="teal"
          action={
            <div className="hidden gap-2 md:grid md:grid-cols-3">
              <MetricChip label="Roles" value={String(rolesQuery.data?.length ?? 0)} tone="teal" />
              <MetricChip
                label="System"
                value={String(rolesQuery.data?.filter((role) => role.system).length ?? 0)}
                tone="indigo"
              />
              <MetricChip
                label="Actions"
                value={String(rolesQuery.data?.reduce((total, role) => total + countPermissions(role.permissions), 0) ?? 0)}
                tone="amber"
              />
            </div>
          }
        >
          {rolesQuery.isError ? <ErrorState error={rolesQuery.error} /> : null}
          <DataTable
            items={rolesQuery.data ?? []}
            columns={roleColumns}
            getRowId={(role) => role.id}
            isLoading={rolesQuery.isLoading}
          />
        </SectionPanel>
        <SectionPanel
          title="User access"
          description="Direct user access overrides for one module at a time."
          icon={UserCog}
          tone="indigo"
          action={
            <Select value={selectedUser?.id ?? ""} onChange={(event) => setSelectedUserId(event.target.value)}>
              {usersQuery.data?.data.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} / {t(user.roleName)}
                </option>
              ))}
            </Select>
          }
        >
          {selectedUser && rolesQuery.data ? (
            <>
              <div className="grid gap-3 border-b border-border/70 p-4 md:grid-cols-4">
                <MetricChip label="Selected user" value={selectedUser.name} tone="indigo" />
                <MetricChip label="Role" value={t(selectedRole?.name ?? selectedUser.roleName)} tone="sky" />
                <MetricChip label="Effective access" value={String(selectedUserPermissionCount)} tone="teal" />
                <MetricChip label="Overrides" value={String(selectedUser.customPermissions.length)} tone="rose" />
              </div>
              <div className="grid gap-4 p-4 lg:grid-cols-[240px_minmax(0,1fr)]">
                <div className="grid content-start gap-2">
                  {MODULE_KEYS.map((moduleKey) => {
                    const active = selectedModule === moduleKey;
                    const overrideCount = selectedUser.customPermissions.filter((item) => item.module === moduleKey).length;

                    return (
                      <Button
                        key={moduleKey}
                        type="button"
                        variant={active ? "secondary" : "outline"}
                        className={cn(
                          "h-auto justify-between px-3 py-2 text-left",
                          active ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15" : "bg-card/80",
                        )}
                        onClick={() => setSelectedModule(moduleKey)}
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <KeyRound className="h-4 w-4 shrink-0" />
                          <span className="truncate">{t(MODULE_LABELS[moduleKey])}</span>
                        </span>
                        {overrideCount > 0 ? <Badge tone="info">{overrideCount}</Badge> : null}
                      </Button>
                    );
                  })}
                </div>
                <div className="min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/35 p-3">
                    <div>
                      <h3 className="text-sm font-semibold">{t(MODULE_LABELS[selectedModule])}</h3>
                      <p className="text-xs text-muted-foreground">
                        {selectedModuleOverrides.length} {t(selectedModuleOverrides.length === 1 ? "custom override in this module." : "custom overrides in this module.")}
                      </p>
                    </div>
                    <PermissionGate module="permissions" action="manage">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant={selectedModuleHasAccess ? "destructive" : "default"}
                          size="sm"
                          disabled={userMutations.updateOverrides.isPending}
                          onClick={() =>
                            selectedModuleHasAccess
                              ? removeModuleAccess(selectedUser, selectedModule)
                              : giveModuleAccess(selectedUser, selectedModule)
                          }
                        >
                          {selectedModuleHasAccess ? (
                            <CircleOff className="h-4 w-4" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          {selectedModuleHasAccess ? "Remove module access" : "Give module access"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={selectedModuleOverrides.length === 0 || userMutations.updateOverrides.isPending}
                          onClick={() => resetModulePermissions(selectedUser, selectedModule)}
                        >
                          <RotateCcw className="h-4 w-4" />
                          Use role defaults
                        </Button>
                      </div>
                    </PermissionGate>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {PERMISSION_ACTIONS.map((action) => {
                      const override = getOverride(selectedUser, selectedModule, action);
                      const roleGrantsAccess = getRoleGrant(selectedUser, rolesQuery.data, selectedModule, action);
                      const hasAccess = getEffectiveAccess(selectedUser, rolesQuery.data, selectedModule, action);
                      const inheritedText = roleGrantsAccess ? "Role allows" : "Role blocks";
                      const overrideText =
                        override?.effect === "allow"
                          ? "Custom allow"
                          : override?.effect === "deny"
                            ? "Custom deny"
                            : inheritedText;

                      return (
                        <div key={action} className="rounded-lg border border-border/70 bg-card/85 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold capitalize">{t(formatAction(action))}</p>
                              <p className="mt-1 text-xs text-muted-foreground">{t(overrideText)}</p>
                            </div>
                            <Badge tone={hasAccess ? "success" : "danger"}>
                              {hasAccess ? "On" : "Off"}
                            </Badge>
                          </div>
                          <PermissionGate module="permissions" action="manage">
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant={hasAccess ? "destructive" : "default"}
                                disabled={userMutations.updateOverrides.isPending}
                                onClick={() => setUserPermission(selectedUser, selectedModule, action, !hasAccess)}
                              >
                                {hasAccess ? (
                                  <CircleOff className="h-4 w-4" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                                {hasAccess ? "Remove access" : "Give access"}
                              </Button>
                              {override ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={userMutations.updateOverrides.isPending}
                                  onClick={() => resetUserPermission(selectedUser, selectedModule, action)}
                                >
                                  <RotateCcw className="h-4 w-4" />
                                  Use role
                                </Button>
                              ) : null}
                            </div>
                          </PermissionGate>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </SectionPanel>
      </div>
      <Dialog
        open={roleDialogOpen}
        title={editingRole ? "Edit role" : "Create role"}
        description="Role permissions control route access, navigation visibility, page content, and action availability."
        onClose={() => setRoleDialogOpen(false)}
        className="max-w-6xl"
      >
        <RoleForm
          role={editingRole}
          pending={roleMutations.createRole.isPending || roleMutations.updateRole.isPending}
          onCancel={() => setRoleDialogOpen(false)}
          onSubmit={async (input) => {
            if (editingRole) {
              await roleMutations.updateRole.mutateAsync({ roleId: editingRole.id, input });
              pushToast({ tone: "success", title: "Role updated" });
            } else {
              await roleMutations.createRole.mutateAsync(input);
              pushToast({ tone: "success", title: "Role created" });
            }
            setRoleDialogOpen(false);
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleteRole)}
        title="Delete role"
        description="Only custom roles can be deleted. Users should be reassigned before deleting a production role."
        destructive
        confirmLabel="Delete"
        pending={roleMutations.deleteRole.isPending}
        onConfirm={() => {
          if (!deleteRole) {
            return;
          }
          roleMutations.deleteRole.mutate(deleteRole.id, {
            onSuccess: () => {
              pushToast({ tone: "success", title: "Role deleted" });
              setDeleteRole(undefined);
            },
          });
        }}
        onClose={() => setDeleteRole(undefined)}
      />
    </RouteGuard>
  );
}
