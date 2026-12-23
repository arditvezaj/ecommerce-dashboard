"use client";

import { FileDown, Pencil, Plus, Power, PowerOff, Trash2 } from "lucide-react";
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
import { MetricChip } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { DealForm } from "@/features/deals/components/deal-form";
import { useDealMutations, useDeals } from "@/features/deals/hooks/use-deals";
import { useI18n } from "@/i18n/i18n-provider";
import { useAppSettings } from "@/features/settings/hooks/use-app-settings";
import { downloadCsvExport, formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import type { DealListRequest, DealSortField } from "@/services/deals-service";
import { useToastStore } from "@/stores/toast-store";
import type { AppSettings, Coupon } from "@/types/domain";

const dealTypes: Array<Coupon["type"] | "all"> = ["all", "percentage", "fixed", "free_shipping"];
const activeStates: Array<DealListRequest["active"]> = ["all", "active", "inactive"];

const formatDealValue = (deal: Coupon, currency: AppSettings["defaultCurrency"], t: (key: string) => string) => {
  if (deal.type === "free_shipping") {
    return t("Free delivery");
  }
  return deal.type === "percentage" ? `${deal.value}%` : formatCurrency(deal.value, currency);
};

const formatDealWindow = (deal: Coupon, t: (key: string) => string) => {
  if (!deal.startsAt && !deal.endsAt) {
    return t("Always on");
  }

  return `${deal.startsAt ? formatDate(deal.startsAt) : t("Now")} - ${
    deal.endsAt ? formatDate(deal.endsAt) : t("No end")
  }`;
};

export function DealsPage() {
  const [request, setRequest] = useState<DealListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    active: "all",
    type: "all",
    sort: { field: "updatedAt", direction: "desc" },
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingDeal, setEditingDeal] = useState<Coupon | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const dealsQuery = useDeals(request);
  const mutations = useDealMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();
  const { defaultCurrency } = useAppSettings();

  const columns = useMemo<readonly DataTableColumn<Coupon, DealSortField>[]>(
    () => [
      {
        id: "deal",
        header: "Deal",
        sortable: "name",
        cell: (deal) => (
          <div>
            <p className="font-medium">{deal.name}</p>
            <p className="text-xs font-semibold text-muted-foreground">{deal.code}</p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        sortable: "active",
        cell: (deal) => <StatusBadge value={deal.active ? "active" : "inactive"} />,
      },
      {
        id: "value",
        header: "Value",
        sortable: "value",
        cell: (deal) => (
          <span className="font-semibold text-primary">{formatDealValue(deal, defaultCurrency, t)}</span>
        ),
      },
      {
        id: "usage",
        header: "Usage",
        sortable: "usageCount",
        cell: (deal) => `${formatNumber(deal.usageCount)} / ${deal.usageLimit ?? t("unlimited")}`,
      },
      {
        id: "window",
        header: "Window",
        cell: (deal) => <span className="text-sm text-muted-foreground">{formatDealWindow(deal, t)}</span>,
      },
      {
        id: "actions",
        header: "Actions",
        cell: (deal) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="coupons" action="update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingDeal(deal);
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
                onClick={() =>
                  mutations.bulkSetDealActive.mutate(
                    { dealIds: [deal.id], active: !deal.active },
                    {
                      onSuccess: () =>
                        pushToast({
                          tone: "success",
                          title: deal.active ? "Deal paused" : "Deal activated",
                        }),
                    },
                  )
                }
              >
                {deal.active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                {deal.active ? "Pause" : "Activate"}
              </Button>
            </PermissionGate>
            <PermissionGate module="coupons" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => {
                  setSelectedIds([deal.id]);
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
    [defaultCurrency, mutations.bulkSetDealActive, pushToast, t],
  );

  const submitDeal = async (input: Parameters<typeof mutations.createDeal.mutateAsync>[0]) => {
    if (editingDeal) {
      await mutations.updateDeal.mutateAsync({ dealId: editingDeal.id, input });
      pushToast({ tone: "success", title: "Deal updated" });
    } else {
      await mutations.createDeal.mutateAsync(input);
      pushToast({ tone: "success", title: "Deal created" });
    }

    setFormOpen(false);
    setEditingDeal(undefined);
  };

  const exportDeals = () => {
    mutations.exportDeals.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "deals.csv");
        pushToast({ tone: "success", title: "Deals exported" });
      },
    });
  };

  const bulkSetActive = (active: boolean) => {
    mutations.bulkSetDealActive.mutate(
      { dealIds: selectedIds, active },
      {
        onSuccess: () => {
          pushToast({ tone: "success", title: active ? "Deals activated" : "Deals paused" });
          setSelectedIds([]);
        },
      },
    );
  };

  const confirmDelete = () => {
    mutations.bulkDeleteDeals.mutate(selectedIds, {
      onSuccess: (result) => {
        pushToast({
          tone: "success",
          title: "Deals deleted",
          description: `${result.affectedIds.length} ${t("deal records removed.")}`,
        });
        setSelectedIds([]);
        setDeleteOpen(false);
      },
    });
  };

  const visibleDeals = dealsQuery.data?.data ?? [];
  const activeVisible = visibleDeals.filter((deal) => deal.active).length;
  const usageVisible = visibleDeals.reduce((total, deal) => total + deal.usageCount, 0);

  return (
    <RouteGuard module="coupons" action="view">
      <PageHeader
        title="Deals"
        description="Create, schedule, pause, delete, and export discount campaigns for checkout."
        actions={
          <>
            <PermissionGate module="coupons" action="export">
              <Button type="button" variant="outline" onClick={exportDeals} disabled={mutations.exportDeals.isPending}>
                <FileDown className="h-4 w-4" />
                Export
              </Button>
            </PermissionGate>
            <PermissionGate module="coupons" action="create">
              <Button
                type="button"
                onClick={() => {
                  setEditingDeal(undefined);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                New deal
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricChip label="Total results" value={formatNumber(dealsQuery.data?.meta.totalItems ?? 0)} tone="teal" />
          <MetricChip label="Active visible" value={formatNumber(activeVisible)} tone="sky" />
          <MetricChip label="Visible usage" value={formatNumber(usageVisible)} tone="amber" />
          <MetricChip label="Selected" value={formatNumber(selectedIds.length)} tone="rose" />
        </div>
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_minmax(180px,auto)_minmax(180px,auto)] md:[&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
          <Input
            placeholder="Search deals, codes, descriptions..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.active}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                active: event.target.value as DealListRequest["active"],
                page: 1,
              }))
            }
          >
            {activeStates.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
          <Select
            value={request.type}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                type: event.target.value as DealListRequest["type"],
                page: 1,
              }))
            }
          >
            {dealTypes.map((type) => (
              <option key={type} value={type}>
                {type === "all" ? "All types" : type === "free_shipping" ? "Free delivery" : type}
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
              <PermissionGate module="coupons" action="update">
                <Button type="button" variant="outline" size="sm" disabled={mutations.bulkSetDealActive.isPending} onClick={() => bulkSetActive(true)}>
                  <Power className="h-4 w-4" />
                  Activate
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={mutations.bulkSetDealActive.isPending} onClick={() => bulkSetActive(false)}>
                  <PowerOff className="h-4 w-4" />
                  Pause
                </Button>
              </PermissionGate>
              <PermissionGate module="coupons" action="delete">
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete selected
                </Button>
              </PermissionGate>
            </div>
          </div>
        ) : null}
        {dealsQuery.isError ? <ErrorState error={dealsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={visibleDeals}
            columns={columns}
            getRowId={(deal) => deal.id}
            isLoading={dealsQuery.isLoading}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
            emptyTitle="No deals found"
            emptyDescription="Create a deal or adjust your filters."
          />
          {dealsQuery.data ? (
            <Pagination
              meta={dealsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog
        open={formOpen}
        title={editingDeal ? "Edit deal" : "Create deal"}
        description="Deals map to coupon and promotion rules used during checkout."
        onClose={() => {
          setFormOpen(false);
          setEditingDeal(undefined);
        }}
      >
        <DealForm
          deal={editingDeal}
          pending={mutations.createDeal.isPending || mutations.updateDeal.isPending}
          onSubmit={submitDeal}
          onCancel={() => {
            setFormOpen(false);
            setEditingDeal(undefined);
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={deleteOpen}
        title="Delete deals"
        description="Selected deals will be removed from the backend."
        confirmLabel="Delete"
        destructive
        pending={mutations.bulkDeleteDeals.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </RouteGuard>
  );
}
