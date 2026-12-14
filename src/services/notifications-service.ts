import {
  asBulkActionResult,
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { BulkActionResult, CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { EntityId, NotificationItem } from "@/types/domain";
import type { ModuleKey } from "@/types/permissions";

export type NotificationSortField = "title" | "module" | "read" | "createdAt";

export type NotificationListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: NotificationSortField; direction: "asc" | "desc" };
  read?: "all" | "read" | "unread";
  module?: ModuleKey | "all";
};

export type UpsertNotificationInput = Omit<NotificationItem, "id" | "createdAt"> & {
  createdAt?: string;
};

export const notificationsService = {
  async list(request: NotificationListRequest): Promise<PaginatedResponse<NotificationItem>> {
    return requestJson<PaginatedResponse<NotificationItem>>({
      path: "/notifications",
      query: buildListQuery(request),
    });
  },

  async create(input: UpsertNotificationInput): Promise<NotificationItem> {
    return requestJson<NotificationItem, UpsertNotificationInput>({
      method: "POST",
      path: "/notifications",
      body: input,
    });
  },

  async update(notificationId: EntityId, input: UpsertNotificationInput): Promise<NotificationItem> {
    return requestJson<NotificationItem, UpsertNotificationInput>({
      method: "PATCH",
      path: `/notifications/${encodeURIComponent(notificationId)}`,
      body: input,
    });
  },

  async setRead(notificationId: EntityId, read: boolean): Promise<NotificationItem> {
    return requestJson<NotificationItem, { read: boolean }>({
      method: "PATCH",
      path: `/notifications/${encodeURIComponent(notificationId)}/read`,
      query: { read },
      body: { read },
    });
  },

  async bulkSetRead(notificationIds: readonly EntityId[], read: boolean): Promise<BulkActionResult> {
    const response = await requestJson<
      BulkActionResult,
      { notificationIds: readonly EntityId[]; read: boolean }
    >({
      method: "POST",
      path: "/notifications/bulk-read",
      body: { notificationIds, read },
    });

    return asBulkActionResult(response, notificationIds);
  },

  async markAllRead(): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult>({
      method: "POST",
      path: "/notifications/mark-all-read",
      body: {},
    });

    return asBulkActionResult(response, []);
  },

  async delete(notificationId: EntityId): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/notifications/${encodeURIComponent(notificationId)}`,
    });

    return asBulkActionResult(response, [notificationId]);
  },

  async bulkDelete(notificationIds: readonly EntityId[]): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult, { notificationIds: readonly EntityId[] }>({
      method: "POST",
      path: "/notifications/bulk-delete",
      body: { notificationIds },
    });

    return asBulkActionResult(response, notificationIds);
  },

  async exportCsv(request: NotificationListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/notifications/export", listQueryBody(request));
  },
};
