"use client";

import { Activity, Pencil, ShieldCheck, UserCheck, UserPlus, ShieldOff, UserRound, UserX } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip, SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useRoles } from "@/features/roles/hooks/use-roles";
import { UserForm } from "@/features/users/components/user-form";
import { useUserMutations, useUsers } from "@/features/users/hooks/use-users";
import { useI18n } from "@/i18n/i18n-provider";
import { countPermissions, resolveUserPermissions } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { UserListRequest, UserSortField } from "@/services/users-service";
import type { AccountStatus, User } from "@/types/domain";

const accountStatuses: Array<AccountStatus | "all"> = ["all", "active", "suspended", "deactivated"];

export function UsersPage() {
  const [request, setRequest] = useState<UserListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    roleId: "all",
    accountStatus: "all",
    sort: { field: "name", direction: "asc" },
  });
  const [editingUser, setEditingUser] = useState<User | undefined>();
  const [detailUser, setDetailUser] = useState<User | undefined>();
  const [resetUser, setResetUser] = useState<User | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const usersQuery = useUsers(request);
  const rolesQuery = useRoles();
  const mutations = useUserMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();

  const columns = useMemo<readonly DataTableColumn<User, UserSortField>[]>(
    () => [
      {
        id: "name",
        header: "User",
        sortable: "name",
        cell: (user) => (
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        ),
      },
      { id: "role", header: "Role", sortable: "roleName", cell: (user) => t(user.roleName) },
      { id: "status", header: "Status", sortable: "accountStatus", cell: (user) => <StatusBadge value={user.accountStatus} /> },
      {
        id: "lastLogin",
        header: "Last login",
        sortable: "lastLoginAt",
        cell: (user) => (user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"),
      },
      {
        id: "overrides",
        header: "Overrides",
        cell: (user) => user.customPermissions.length,
      },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (user) => (
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDetailUser(user)}>
              <Activity className="h-4 w-4" />
              Activity
            </Button>
            <PermissionGate module="users" action="update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingUser(user);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={mutations.setAccountStatus.isPending}
                className={
                  user.accountStatus === "active"
                    ? "border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                    : "border-success/25 text-success hover:border-success/40 hover:bg-success-soft"
                }
                onClick={() =>
                  mutations.setAccountStatus.mutate(
                    {
                      userId: user.id,
                      accountStatus: user.accountStatus === "active" ? "suspended" : "active",
                    },
                    {
                      onSuccess: () => pushToast({ tone: "success", title: "Account status updated" }),
                    },
                  )
                }
              >
                {user.accountStatus === "active" ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                {user.accountStatus === "active" ? "Suspend" : "Activate"}
              </Button>
            </PermissionGate>
            {user.twoFactorEnabled ? (
              <PermissionGate module="users" action="manage">
                <Button type="button" variant="outline" size="sm" onClick={() => setResetUser(user)}>
                  <ShieldOff className="h-4 w-4" />
                  Reset two-factor
                </Button>
              </PermissionGate>
            ) : null}
          </div>
        ),
      },
    ],
    [mutations.setAccountStatus, pushToast, t],
  );

  return (
    <RouteGuard module="users" action="view">
      <PageHeader
        title="User and Employee Management"
        description="Manage customers, workers, managers, administrators, roles, statuses, and activity."
        actions={
          <PermissionGate module="users" action="create">
            <Button
              type="button"
              onClick={() => {
                setEditingUser(undefined);
                setFormOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" />
              New user
            </Button>
          </PermissionGate>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-[minmax(220px,1fr)_minmax(220px,auto)_minmax(220px,auto)]">
          <Input
            placeholder="Search users, emails, roles..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.roleId}
            onChange={(event) => setRequest((current) => ({ ...current, roleId: event.target.value, page: 1 }))}
          >
            <option value="all">All roles</option>
            {rolesQuery.data?.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </Select>
          <Select
            value={request.accountStatus}
            onChange={(event) => setRequest((current) => ({ ...current, accountStatus: event.target.value as AccountStatus | "all", page: 1 }))}
          >
            {accountStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
        </div>
        {usersQuery.isError ? <ErrorState error={usersQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={usersQuery.data?.data ?? []}
            columns={columns}
            getRowId={(user) => user.id}
            isLoading={usersQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
          />
          {usersQuery.data ? (
            <Pagination
              meta={usersQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog
        open={formOpen}
        title={editingUser ? "Edit user" : "Create user"}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(undefined);
        }}
      >
        <UserForm
          user={editingUser}
          roles={rolesQuery.data ?? []}
          pending={mutations.createUser.isPending || mutations.updateUser.isPending}
          onCancel={() => {
            setFormOpen(false);
            setEditingUser(undefined);
          }}
          onSubmit={async (input) => {
            if (editingUser) {
              await mutations.updateUser.mutateAsync({ userId: editingUser.id, input });
              pushToast({ tone: "success", title: "User updated" });
            } else {
              await mutations.createUser.mutateAsync(input);
              pushToast({ tone: "success", title: "User created" });
            }
            setFormOpen(false);
            setEditingUser(undefined);
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={Boolean(resetUser)}
        title="Reset two-factor"
        description="This user will sign in with the password alone until they turn two-factor on again."
        confirmLabel="Reset two-factor"
        destructive
        pending={mutations.resetTwoFactor.isPending}
        onClose={() => setResetUser(undefined)}
        onConfirm={() => {
          if (resetUser) {
            mutations.resetTwoFactor.mutate(resetUser.id, {
              onSuccess: () => {
                pushToast({ tone: "success", title: "Two-factor reset" });
                setResetUser(undefined);
              },
            });
          }
        }}
      />
      <Dialog open={Boolean(detailUser)} title="Activity history" onClose={() => setDetailUser(undefined)} className="max-w-xl">
        {detailUser ? (
          <div className="space-y-4">
            <SectionPanel title={detailUser.name} description={detailUser.email} icon={UserRound} tone="sky">
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <MetricChip label="Role" value={t(detailUser.roleName)} tone="sky" />
                {rolesQuery.data ? (
                  <MetricChip
                    label="Effective permissions"
                    value={String(countPermissions(resolveUserPermissions(detailUser, rolesQuery.data)))}
                    tone="teal"
                  />
                ) : null}
              </div>
            </SectionPanel>
            <SectionPanel title="Recent activity" icon={Activity} tone="indigo">
              <div className="grid gap-3 p-4">
              {detailUser.activityHistory.map((activity) => (
                <VisualRow
                  key={activity.id}
                  icon={ShieldCheck}
                  tone="indigo"
                  title={activity.action}
                  description={`${activity.module} / ${formatDateTime(activity.happenedAt)}`}
                />
              ))}
              {detailUser.activityHistory.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">{t("No activity yet.")}</p>
              ) : null}
              </div>
            </SectionPanel>
          </div>
        ) : null}
      </Dialog>
    </RouteGuard>
  );
}
