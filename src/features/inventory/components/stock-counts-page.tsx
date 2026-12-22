"use client";

import { ArrowLeft, Eye, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { LinkButton } from "@/components/shared/link-button";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { isOpenWarehouse, useWarehouses } from "@/features/inventory/hooks/use-inventory";
import { useStocktake, useStocktakeMutations, useStocktakes } from "@/features/inventory/hooks/use-stock-operations";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { cn, formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { PageRequest } from "@/types/api";
import type { EntityId, Stocktake, StocktakeDetail } from "@/types/domain";

const isCount = (text: string) => /^\d{1,7}$/.test(text) && Number(text) <= 1_000_000;

/** Entering counts, saving them, and booking the differences. */
function StockCountDialog({
  stocktakeId,
  warehouseName,
  onClose,
}: {
  stocktakeId: EntityId;
  warehouseName: (id: EntityId) => string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const countQuery = useStocktake(stocktakeId);
  const mutations = useStocktakeMutations();
  const canUpdate = useCan("inventory", "update");
  const pushToast = useToastStore((state) => state.pushToast);
  const [search, setSearch] = useState("");
  // Only what was typed since the last save.
  const [entered, setEntered] = useState<Record<EntityId, string>>({});
  const [confirm, setConfirm] = useState<"complete" | "cancel" | null>(null);
  const stocktake = countQuery.data;
  const editable = canUpdate && stocktake?.status === "open";
  const saving = mutations.saveCounts.isPending;

  const changed = Object.entries(entered).filter(([, text]) => text !== "");
  const valid = changed.every(([, text]) => isCount(text));
  useUnsavedChanges(changed.length > 0);

  const term = search.trim().toLowerCase();
  const items = (stocktake?.items ?? []).filter(
    (item) => !term || item.name.toLowerCase().includes(term) || item.sku.toLowerCase().includes(term),
  );
  const counted = (stocktake?.items ?? []).filter((item) => item.counted !== null).length;

  const difference = (item: StocktakeDetail["items"][number]) => {
    const text = entered[item.id];
    const value = text !== undefined && isCount(text) ? Number(text) : item.counted;
    return value === null ? null : value - item.expected;
  };

  const save = () =>
    mutations.saveCounts.mutate(
      { id: stocktakeId, counts: changed.map(([itemId, text]) => ({ itemId, counted: Number(text) })) },
      {
        onSuccess: () => {
          setEntered({});
          pushToast({ tone: "success", title: "Counts saved" });
        },
      },
    );

  const finish = (title: string) => ({
    onSuccess: () => {
      setConfirm(null);
      setEntered({});
      pushToast({ tone: "success", title });
    },
  });

  return (
    <>
      <Dialog open title={stocktake?.number ?? "Stock count"} onClose={onClose}>
        {countQuery.isError ? <ErrorState error={countQuery.error} /> : null}
        {countQuery.isLoading ? <Skeleton className="h-56 w-full" /> : null}
        {stocktake ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{warehouseName(stocktake.warehouseId)}</p>
                <p className="text-muted-foreground">
                  {t("Counted")}: {counted} / {stocktake.items.length}
                </p>
              </div>
              <StatusBadge value={stocktake.status} />
            </div>
            {stocktake.note ? <p className="whitespace-pre-line text-sm">{stocktake.note}</p> : null}
            <Input
              type="search"
              placeholder="Search products by name or SKU..."
              aria-label="Search products by name or SKU..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="max-h-[50vh] overflow-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">{t("Product")}</th>
                    <th className="px-3 py-2 text-right">{t("Expected")}</th>
                    <th className="px-3 py-2 text-right">{t("Counted")}</th>
                    <th className="px-3 py-2 text-right">{t("Difference")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const delta = difference(item);
                    const text = entered[item.id];
                    return (
                      <tr key={item.id} className="border-t border-border">
                        <td className="px-3 py-2">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.sku}</p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{item.expected}</td>
                        <td className="px-3 py-2 text-right">
                          {editable ? (
                            <Input
                              inputMode="numeric"
                              className={cn(
                                "ml-auto h-9 w-24 text-right",
                                text && !isCount(text) && "border-destructive",
                              )}
                              aria-label={`${t("Counted")}: ${item.name}`}
                              aria-invalid={Boolean(text && !isCount(text))}
                              value={text ?? item.counted ?? ""}
                              disabled={saving}
                              onChange={(event) =>
                                setEntered((current) => ({ ...current, [item.id]: event.target.value.trim() }))
                              }
                            />
                          ) : (
                            <span className="tabular-nums">{item.counted ?? "–"}</span>
                          )}
                        </td>
                        <td
                          className={cn(
                            "px-3 py-2 text-right font-medium tabular-nums",
                            delta && (delta < 0 ? "text-danger" : "text-success"),
                          )}
                        >
                          {delta === null ? "–" : delta > 0 ? `+${delta}` : delta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {editable ? (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                  onClick={() => setConfirm("cancel")}
                  disabled={saving}
                >
                  Cancel count
                </Button>
                <Button type="button" variant="outline" onClick={save} disabled={saving || !changed.length || !valid}>
                  {saving ? "Saving..." : "Save counts"}
                </Button>
                <Button
                  type="button"
                  onClick={() => setConfirm("complete")}
                  disabled={saving || changed.length > 0 || counted === 0}
                  title={changed.length > 0 ? t("Save the counts first") : undefined}
                >
                  Complete count
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={confirm === "complete"}
        title="Complete count"
        description="Stock is set to the counted quantities. Items nobody counted stay as they are."
        confirmLabel="Complete count"
        pending={mutations.complete.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() => mutations.complete.mutate(stocktakeId, finish("Stock count completed"))}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        title="Cancel count"
        description="The counts are discarded and stock does not change."
        confirmLabel="Cancel count"
        destructive
        pending={mutations.cancel.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() => mutations.cancel.mutate(stocktakeId, finish("Stock count cancelled"))}
      />
    </>
  );
}

export function StockCountsPage() {
  const { t } = useI18n();
  const [request, setRequest] = useState<PageRequest>({ page: 1, pageSize: 10 });
  const [selectedId, setSelectedId] = useState<EntityId | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [warehouseId, setWarehouseId] = useState("");
  const [note, setNote] = useState("");
  const countsQuery = useStocktakes(request);
  const warehousesQuery = useWarehouses();
  const { create } = useStocktakeMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const warehouses = warehousesQuery.data;

  const columns = useMemo<readonly DataTableColumn<Stocktake, string>[]>(
    () => [
      { id: "number", header: "Stock count", cell: (row) => <span className="font-medium">{row.number}</span> },
      {
        id: "warehouse",
        header: "Warehouse",
        cell: (row) => warehouses?.find((warehouse) => warehouse.id === row.warehouseId)?.name ?? "–",
      },
      { id: "items", header: "Items", cell: (row) => row._count?.items ?? "–" },
      { id: "status", header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
      { id: "created", header: "Started", cell: (row) => formatDateTime(row.createdAt) },
      {
        id: "completed",
        header: "Completed",
        cell: (row) => (row.completedAt ? formatDateTime(row.completedAt) : "–"),
      },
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
    [warehouses],
  );

  return (
    <RouteGuard module="inventory" action="view">
      <PageHeader
        title="Stock counts"
        description="Count what is in a warehouse and correct the stock."
        actions={
          <>
            <LinkButton href="/inventory">
              <ArrowLeft className="h-4 w-4" />
              {t("Back to inventory")}
            </LinkButton>
            <PermissionGate module="inventory" action="update">
              <Button type="button" onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" />
                New stock count
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        {countsQuery.isError ? <ErrorState error={countsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={countsQuery.data?.data ?? []}
            columns={columns}
            getRowId={(row) => row.id}
            isLoading={countsQuery.isLoading}
          />
          {countsQuery.data ? (
            <Pagination
              meta={countsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      {selectedId ? (
        <StockCountDialog
          key={selectedId}
          stocktakeId={selectedId}
          warehouseName={(id) => warehouses?.find((warehouse) => warehouse.id === id)?.name ?? t("Unknown")}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
      <Dialog
        open={formOpen}
        title="New stock count"
        description="Lists everything the warehouse stocks."
        onClose={() => setFormOpen(false)}
        className="max-w-md"
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate(
              { warehouseId, note: note.trim() || undefined },
              {
                onSuccess: (row) => {
                  pushToast({ tone: "success", title: "Stock count started" });
                  setFormOpen(false);
                  setNote("");
                  setSelectedId(row.id);
                },
              },
            );
          }}
        >
          <FormField label="Warehouse" htmlFor="count-warehouse">
            <Select
              id="count-warehouse"
              required
              value={warehouseId}
              onChange={(event) => setWarehouseId(event.target.value)}
            >
              <option value="">Select a warehouse.</option>
              {warehouses?.filter(isOpenWarehouse).map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Note (optional)" htmlFor="count-note">
            <Textarea id="count-note" maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={create.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending || !warehouseId}>
              {create.isPending ? "Saving..." : "Start count"}
            </Button>
          </div>
        </form>
      </Dialog>
    </RouteGuard>
  );
}
