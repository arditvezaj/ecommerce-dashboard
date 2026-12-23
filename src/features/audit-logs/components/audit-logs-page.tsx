"use client";

import { FileDown } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip } from "@/components/shared/section-panel";
import { useAuditLogMutations, useAuditLogs } from "@/features/audit-logs/hooks/use-audit-logs";
import { useI18n } from "@/i18n/i18n-provider";
import { downloadCsvExport, formatDateTime, formatNumber } from "@/lib/utils";
import type { AuditLogListRequest, AuditLogSortField } from "@/services/audit-logs-service";
import { useToastStore } from "@/stores/toast-store";
import type { AuditLog } from "@/types/domain";
import { MODULE_KEYS, MODULE_LABELS, PERMISSION_ACTIONS, type ModuleKey, type PermissionAction } from "@/types/permissions";

export function AuditLogsPage() {
  const [request, setRequest] = useState<AuditLogListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    module: "all",
    action: "all",
    sort: { field: "createdAt", direction: "desc" },
  });
  const auditLogsQuery = useAuditLogs(request);
  const mutations = useAuditLogMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();

  const columns = useMemo<readonly DataTableColumn<AuditLog, AuditLogSortField>[]>(
    () => [
      {
        id: "actor",
        header: "Actor",
        sortable: "actor",
        cell: (log) => (
          <div>
            <p className="font-medium">{log.actor}</p>
            <p className="text-xs text-muted-foreground">{formatDateTime(log.createdAt)}</p>
          </div>
        ),
      },
      {
        id: "action",
        header: "Action",
        sortable: "action",
        cell: (log) => <Badge tone="info">{log.action}</Badge>,
      },
      {
        id: "module",
        header: "Module",
        sortable: "module",
        cell: (log) => <Badge>{MODULE_LABELS[log.module]}</Badge>,
      },
      {
        id: "target",
        header: "Target",
        sortable: "target",
        cell: (log) => <span className="text-sm text-muted-foreground">{log.target}</span>,
      },
    ],
    [],
  );

  const exportAuditLogs = () => {
    mutations.exportAuditLogs.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "audit-logs.csv");
        pushToast({ tone: "success", title: "Audit logs exported" });
      },
    });
  };

  const visibleLogs = auditLogsQuery.data?.data ?? [];

  return (
    <RouteGuard module="auditLogs" action="view">
      <PageHeader
        title="Audit Logs"
        description="Review platform changes, actors, modules, actions, and export compliance history."
        actions={
          <PermissionGate module="auditLogs" action="export">
            <Button
              type="button"
              variant="outline"
              onClick={exportAuditLogs}
              disabled={mutations.exportAuditLogs.isPending}
            >
              <FileDown className="h-4 w-4" />
              Export
            </Button>
          </PermissionGate>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricChip label="Total results" value={formatNumber(auditLogsQuery.data?.meta.totalItems ?? 0)} tone="teal" />
          <MetricChip
            label="Modules visible"
            value={formatNumber(new Set(visibleLogs.map((log) => log.module)).size)}
            tone="indigo"
          />
          <MetricChip
            label="Updates visible"
            value={formatNumber(visibleLogs.filter((log) => log.action === "update").length)}
            tone="amber"
          />
          <MetricChip label="Current page" value={formatNumber(auditLogsQuery.data?.meta.page ?? 1)} tone="sky" />
        </div>
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_minmax(200px,auto)_minmax(180px,auto)] md:[&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
          <Input
            placeholder="Search actors, targets, modules..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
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
          <Select
            value={request.action}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                action: event.target.value as PermissionAction | "all",
                page: 1,
              }))
            }
          >
            <option value="all">All actions</option>
            {PERMISSION_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {t(action)}
              </option>
            ))}
          </Select>
        </div>
        {auditLogsQuery.isError ? <ErrorState error={auditLogsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={visibleLogs}
            columns={columns}
            getRowId={(log) => log.id}
            isLoading={auditLogsQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
            emptyTitle="No audit logs found"
            emptyDescription="Try adjusting your audit filters."
          />
          {auditLogsQuery.data ? (
            <Pagination
              meta={auditLogsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
    </RouteGuard>
  );
}
