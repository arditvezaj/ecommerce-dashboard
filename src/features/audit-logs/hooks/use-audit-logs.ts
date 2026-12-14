"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { auditLogsService, type AuditLogListRequest } from "@/services/audit-logs-service";

export function useAuditLogs(request: AuditLogListRequest) {
  return useQuery({
    queryKey: queryKeys.auditLogs.list(request),
    queryFn: () => auditLogsService.list(request),
  });
}

export function useAuditLogMutations() {
  return {
    exportAuditLogs: useMutation({
      mutationFn: (request: AuditLogListRequest) => auditLogsService.exportCsv(request),
    }),
  };
}
