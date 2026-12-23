"use client";

import { Bell, CheckCheck, FileDown, MailOpen, MailPlus, Pencil, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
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
import { MetricChip } from "@/components/shared/section-panel";
import { NotificationForm } from "@/features/notifications/components/notification-form";
import {
  useNotificationMutations,
  useNotifications,
} from "@/features/notifications/hooks/use-notifications";
import { useI18n } from "@/i18n/i18n-provider";
import { downloadCsvExport, formatDateTime, formatNumber } from "@/lib/utils";
import type {
  NotificationListRequest,
  NotificationSortField,
} from "@/services/notifications-service";
import { useToastStore } from "@/stores/toast-store";
import type { NotificationItem } from "@/types/domain";
import { MODULE_KEYS, MODULE_LABELS, type ModuleKey } from "@/types/permissions";

const readStates: Array<NotificationListRequest["read"]> = ["all", "unread", "read"];

export function NotificationsPage() {
  const [request, setRequest] = useState<NotificationListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    read: "all",
    module: "all",
    sort: { field: "createdAt", direction: "desc" },
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingNotification, setEditingNotification] = useState<NotificationItem | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const notificationsQuery = useNotifications(request);
  const mutations = useNotificationMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();

  const setNotificationRead = useCallback((notificationId: string, read: boolean) => {
    mutations.setNotificationRead.mutate(
      { notificationId, read },
      {
        onSuccess: () =>
          pushToast({
            tone: "success",
            title: read ? "Notification marked read" : "Notification marked unread",
          }),
      },
    );
  }, [mutations.setNotificationRead, pushToast]);

  const columns = useMemo<readonly DataTableColumn<NotificationItem, NotificationSortField>[]>(
    () => [
      {
        id: "title",
        header: "Notification",
        sortable: "title",
        cell: (notification) => (
          <div>
            <p className="font-medium">{notification.title}</p>
            <p className="text-sm text-muted-foreground">{notification.message}</p>
          </div>
        ),
      },
      {
        id: "module",
        header: "Module",
        sortable: "module",
        cell: (notification) => <Badge tone="info">{MODULE_LABELS[notification.module]}</Badge>,
      },
      {
        id: "status",
        header: "Status",
        sortable: "read",
        cell: (notification) => (
          <Badge tone={notification.read ? "neutral" : "warning"}>
            {notification.read ? "read" : "unread"}
          </Badge>
        ),
      },
      {
        id: "created",
        header: "Created",
        sortable: "createdAt",
        cell: (notification) => formatDateTime(notification.createdAt),
      },
      {
        id: "actions",
        header: "Actions",
        cell: (notification) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="notifications" action="update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setNotificationRead(notification.id, !notification.read)}
              >
                <MailOpen className="h-4 w-4" />
                {notification.read ? "Unread" : "Read"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingNotification(notification);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="notifications" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => {
                  setSelectedIds([notification.id]);
                  setDeleteOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
        className: "text-right",
      },
    ],
    [setNotificationRead],
  );

  const submitNotification = async (
    input: Parameters<typeof mutations.createNotification.mutateAsync>[0],
  ) => {
    if (editingNotification) {
      await mutations.updateNotification.mutateAsync({
        notificationId: editingNotification.id,
        input,
      });
      pushToast({ tone: "success", title: "Notification updated" });
    } else {
      await mutations.createNotification.mutateAsync(input);
      pushToast({ tone: "success", title: "Notification created" });
    }

    setFormOpen(false);
    setEditingNotification(undefined);
  };

  const exportNotifications = () => {
    mutations.exportNotifications.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "notifications.csv");
        pushToast({ tone: "success", title: "Notifications exported" });
      },
    });
  };

  const bulkSetRead = (read: boolean) => {
    mutations.bulkSetNotificationRead.mutate(
      { notificationIds: selectedIds, read },
      {
        onSuccess: () => {
          pushToast({
            tone: "success",
            title: read ? "Notifications marked read" : "Notifications marked unread",
          });
          setSelectedIds([]);
        },
      },
    );
  };

  const markAllRead = () => {
    mutations.markAllNotificationsRead.mutate(undefined, {
      onSuccess: (result) => {
        pushToast({
          tone: "success",
          title: "Notifications marked read",
          description: `${result.affectedIds.length} ${t("unread notifications cleared.")}`,
        });
      },
    });
  };

  const confirmDelete = () => {
    mutations.bulkDeleteNotifications.mutate(selectedIds, {
      onSuccess: (result) => {
        pushToast({
          tone: "success",
          title: "Notifications deleted",
          description: `${result.affectedIds.length} ${t("notification records removed.")}`,
        });
        setSelectedIds([]);
        setDeleteOpen(false);
      },
    });
  };

  const visibleNotifications = notificationsQuery.data?.data ?? [];
  const unreadVisible = visibleNotifications.filter((notification) => !notification.read).length;

  return (
    <RouteGuard module="notifications" action="view">
      <PageHeader
        title="Notifications"
        description="Create, target, read, archive, and export operational alerts for the admin workspace."
        actions={
          <>
            <PermissionGate module="notifications" action="export">
              <Button
                type="button"
                variant="outline"
                onClick={exportNotifications}
                disabled={mutations.exportNotifications.isPending}
              >
                <FileDown className="h-4 w-4" />
                Export
              </Button>
            </PermissionGate>
            <PermissionGate module="notifications" action="update">
              <Button
                type="button"
                variant="outline"
                onClick={markAllRead}
                disabled={mutations.markAllNotificationsRead.isPending}
              >
                <CheckCheck className="h-4 w-4" />
                Mark all read
              </Button>
            </PermissionGate>
            <PermissionGate module="notifications" action="create">
              <Button
                type="button"
                onClick={() => {
                  setEditingNotification(undefined);
                  setFormOpen(true);
                }}
              >
                <MailPlus className="h-4 w-4" />
                New notification
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricChip
            label="Total results"
            value={formatNumber(notificationsQuery.data?.meta.totalItems ?? 0)}
            tone="teal"
          />
          <MetricChip label="Unread visible" value={formatNumber(unreadVisible)} tone="amber" />
          <MetricChip
            label="Modules visible"
            value={formatNumber(new Set(visibleNotifications.map((notification) => notification.module)).size)}
            tone="indigo"
          />
          <MetricChip label="Selected" value={formatNumber(selectedIds.length)} tone="rose" />
        </div>
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_minmax(180px,auto)_minmax(200px,auto)] md:[&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
          <Input
            placeholder="Search notifications, messages, modules..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.read}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                read: event.target.value as NotificationListRequest["read"],
                page: 1,
              }))
            }
          >
            {readStates.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
          <Select
            value={request.module}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                module: event.target.value as ModuleKey | "all",
                page: 1,
              }))
            }
          >
            <option value="all">All modules</option>
            {MODULE_KEYS.map((module) => (
              <option key={module} value={module}>
                {t(MODULE_LABELS[module])}
              </option>
            ))}
          </Select>
        </div>
        {selectedIds.length > 0 ? (
          <div className="surface-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3">
            <span className="text-sm text-muted-foreground">
              {selectedIds.length} {t("selected")}
            </span>
            <div className="flex flex-wrap gap-2">
              <PermissionGate module="notifications" action="update">
                <Button type="button" variant="outline" size="sm" onClick={() => bulkSetRead(true)}>
                  <MailOpen className="h-4 w-4" />
                  Mark read
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => bulkSetRead(false)}>
                  <Bell className="h-4 w-4" />
                  Mark unread
                </Button>
              </PermissionGate>
              <PermissionGate module="notifications" action="delete">
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete selected
                </Button>
              </PermissionGate>
            </div>
          </div>
        ) : null}
        {notificationsQuery.isError ? <ErrorState error={notificationsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={visibleNotifications}
            columns={columns}
            getRowId={(notification) => notification.id}
            isLoading={notificationsQuery.isLoading}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
            emptyTitle="No notifications found"
            emptyDescription="Create an alert or adjust your filters."
          />
          {notificationsQuery.data ? (
            <Pagination
              meta={notificationsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog
        open={formOpen}
        title={editingNotification ? "Edit notification" : "Create notification"}
        description="Notifications appear in the admin alert center and can be targeted to a module."
        onClose={() => {
          setFormOpen(false);
          setEditingNotification(undefined);
        }}
      >
        <NotificationForm
          notification={editingNotification}
          pending={mutations.createNotification.isPending || mutations.updateNotification.isPending}
          onSubmit={submitNotification}
          onCancel={() => {
            setFormOpen(false);
            setEditingNotification(undefined);
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={deleteOpen}
        title="Delete notifications"
        description="Selected notifications will be removed from the backend."
        confirmLabel="Delete"
        destructive
        pending={mutations.bulkDeleteNotifications.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </RouteGuard>
  );
}
