"use client";

import { Eye } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { ReturnDetailDialog } from "@/features/returns/components/return-detail-dialog";
import { useReturns } from "@/features/returns/hooks/use-returns";
import { useI18n } from "@/i18n/i18n-provider";
import { RETURN_REASON_LABELS } from "@/lib/return-reasons";
import { formatDate } from "@/lib/utils";
import type { ReturnListRequest, ReturnSortField } from "@/services/returns-service";
import type { ReturnRequest, ReturnStatus } from "@/types/domain";

const statusFilters: Array<{ value: ReturnStatus | "all"; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "requested", label: "Requested" },
  { value: "approved", label: "Approved" },
  { value: "received", label: "Received" },
  { value: "refunded", label: "Refunded" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

export function ReturnsPage() {
  const { t } = useI18n();
  const router = useRouter();
  // Orders link to a return with /returns?return=<id>.
  const linkedReturnId = useSearchParams().get("return");
  const [selectedId, setSelectedId] = useState<string | null>(linkedReturnId);
  const [request, setRequest] = useState<ReturnListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    status: "all",
    sort: { field: "createdAt", direction: "desc" },
  });
  const returnsQuery = useReturns(request);

  const columns = useMemo<readonly DataTableColumn<ReturnRequest, ReturnSortField>[]>(
    () => [
      {
        id: "number",
        header: "Return",
        cell: (row) => (
          <div>
            <p className="font-medium">{row.number}</p>
            <p className="text-xs text-muted-foreground">{row.order.number}</p>
          </div>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        cell: (row) => (
          <div>
            <p>{row.customerName}</p>
            <p className="text-xs text-muted-foreground">{row.customerEmail}</p>
          </div>
        ),
      },
      { id: "reason", header: "Reason", cell: (row) => t(RETURN_REASON_LABELS[row.reason] ?? row.reason) },
      {
        id: "items",
        header: "Items",
        cell: (row) => row.items.reduce((total, item) => total + item.quantity, 0),
      },
      { id: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      { id: "createdAt", header: "Requested", sortable: "createdAt", cell: (row) => formatDate(row.createdAt) },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (row) => (
          <Button type="button" variant="outline" size="sm" onClick={() => setSelectedId(row.id)}>
            <Eye className="h-4 w-4" />
            Details
          </Button>
        ),
      },
    ],
    [t],
  );

  return (
    <RouteGuard module="orders" action="view">
      <PageHeader title="Returns" description="Answer return requests, receive the items and refund them." />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-[minmax(220px,1fr)_minmax(220px,auto)]">
          <Input
            placeholder="Search returns, orders, customers..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            aria-label="Filter by status"
            value={request.status}
            onChange={(event) =>
              setRequest((current) => ({ ...current, status: event.target.value as ReturnStatus | "all", page: 1 }))
            }
          >
            {statusFilters.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </Select>
        </div>
        {returnsQuery.isError ? <ErrorState error={returnsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={returnsQuery.data?.data ?? []}
            columns={columns}
            getRowId={(row) => row.id}
            isLoading={returnsQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
            emptyDescription="Return requests from customers appear here."
          />
          {returnsQuery.data ? (
            <Pagination
              meta={returnsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      {selectedId ? (
        <ReturnDetailDialog
          key={selectedId}
          returnId={selectedId}
          onClose={() => {
            setSelectedId(null);
            if (linkedReturnId) {
              router.replace("/returns");
            }
          }}
        />
      ) : null}
    </RouteGuard>
  );
}
