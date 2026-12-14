import {
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import { isApiError } from "@/lib/errors";
import type { CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { AuditLog } from "@/types/domain";
import type { ModuleKey, PermissionAction } from "@/types/permissions";

export type AuditLogSortField = "actor" | "action" | "module" | "target" | "createdAt";

export type AuditLogListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: AuditLogSortField; direction: "asc" | "desc" };
  module?: ModuleKey | "all";
  action?: PermissionAction | "all";
};

export const auditLogsService = {
  async list(request: AuditLogListRequest): Promise<PaginatedResponse<AuditLog>> {
    try {
      return await requestJson<PaginatedResponse<AuditLog>>({
        path: "/audit-logs",
        query: buildListQuery(request),
      });
    } catch (error) {
      if (isApiError(error) && error.response.code === "SERVER_ERROR") {
        return {
          data: [],
          meta: {
            page: request.page,
            pageSize: request.pageSize,
            totalItems: 0,
            totalPages: 1,
          },
        };
      }

      throw error;
    }
  },

  async exportCsv(request: AuditLogListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/audit-logs/export", listQueryBody(request));
  },
};
