"use client";

import {
  ArrowLeftRight,
  ClipboardList,
  FileDown,
  History,
  PackageCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  Warehouse,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { LinkButton } from "@/components/shared/link-button";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip, SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useAllProducts } from "@/features/products/hooks/use-products";
import { StockAdjustmentForm } from "@/features/inventory/components/stock-adjustment-form";
import { useInventory, useInventoryMutations, useStockMovements, useWarehouses } from "@/features/inventory/hooks/use-inventory";
import { useI18n } from "@/i18n/i18n-provider";
import { downloadCsvExport, formatDateTime, formatNumber } from "@/lib/utils";
import type { InventoryListRequest, InventorySortField } from "@/services/inventory-service";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";
import type { InventoryItem } from "@/types/domain";

export function InventoryPage() {
  const [request, setRequest] = useState<InventoryListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    warehouseId: "all",
    lowStockOnly: false,
    sort: { field: "updatedAt", direction: "desc" },
  });
  const [adjustOpen, setAdjustOpen] = useState(false);
  const inventoryQuery = useInventory(request);
  const movementsQuery = useStockMovements();
  const productsQuery = useAllProducts();
  const warehousesQuery = useWarehouses();
  const mutations = useInventoryMutations();
  const user = useAuthStore((state) => state.user);
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();
  const totalVisibleStock = inventoryQuery.data?.data.reduce((total, item) => total + item.currentStock, 0) ?? 0;
  const visibleLowStock = inventoryQuery.data?.data.filter((item) => item.currentStock <= item.lowStockThreshold).length ?? 0;

  const columns = useMemo<readonly DataTableColumn<InventoryItem, InventorySortField>[]>(
    () => [
      {
        id: "product",
        header: "Product",
        cell: (item) => (
          <div>
            <p className="font-medium">{item.productName}</p>
            <p className="text-xs text-muted-foreground">
              {item.variantName ?? t("Product")} / {item.sku}
            </p>
          </div>
        ),
      },
      { id: "warehouse", header: "Warehouse", cell: (item) => item.warehouseName },
      {
        id: "stock",
        header: "Stock",
        cell: (item) => (
          <div className="flex items-center gap-2">
            <span>{formatNumber(item.currentStock)}</span>
            {item.currentStock <= item.lowStockThreshold ? <StatusBadge value="low stock" /> : null}
            {item.currentStock === 0 ? <StatusBadge value="out-of-stock" /> : null}
          </div>
        ),
      },
      { id: "incoming", header: "Incoming", cell: (item) => formatNumber(item.incomingStock) },
      { id: "outgoing", header: "Outgoing", cell: (item) => formatNumber(item.outgoingStock) },
      { id: "updated", header: "Updated", sortable: "updatedAt", cell: (item) => formatDateTime(item.updatedAt) },
    ],
    [t],
  );

  const exportInventory = () => {
    mutations.exportInventory.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "inventory.csv");
        pushToast({ tone: "success", title: "Inventory exported" });
      },
    });
  };

  return (
    <RouteGuard module="inventory" action="view">
      <PageHeader
        title="Inventory Management"
        description="Monitor stock levels, warehouse quantities, low-stock alerts, and stock movement history."
        actions={
          <>
            <PermissionGate module="inventory" action="export">
              <Button type="button" variant="outline" onClick={exportInventory} disabled={mutations.exportInventory.isPending}>
                <FileDown className="h-4 w-4" />
                Export
              </Button>
            </PermissionGate>
            <PermissionGate module="inventory" action="update">
              <Button type="button" onClick={() => setAdjustOpen(true)}>
                <SlidersHorizontal className="h-4 w-4" />
                Adjust stock
              </Button>
            </PermissionGate>
          </>
        }
      />
      <nav className="flex flex-wrap gap-2 px-4 pt-4 sm:px-8" aria-label={t("Stock operations")}>
        <LinkButton href="/inventory/purchase-orders">
          <ShoppingCart className="h-4 w-4" />
          {t("Purchase orders")}
        </LinkButton>
        <LinkButton href="/inventory/suppliers">
          <Truck className="h-4 w-4" />
          {t("Suppliers")}
        </LinkButton>
        <LinkButton href="/inventory/transfers">
          <ArrowLeftRight className="h-4 w-4" />
          {t("Stock transfers")}
        </LinkButton>
        <LinkButton href="/inventory/stock-counts">
          <ClipboardList className="h-4 w-4" />
          {t("Stock counts")}
        </LinkButton>
      </nav>
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <MetricChip label="Visible stock" value={formatNumber(totalVisibleStock)} tone="teal" />
          <MetricChip label="Low stock rows" value={formatNumber(visibleLowStock)} tone="amber" />
          <MetricChip label="Warehouses" value={formatNumber(warehousesQuery.data?.length ?? 0)} tone="sky" />
        </div>
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-[minmax(220px,1fr)_minmax(220px,auto)_auto]">
          <Input
            placeholder="Search stock, SKUs, warehouses..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.warehouseId}
            onChange={(event) => setRequest((current) => ({ ...current, warehouseId: event.target.value, page: 1 }))}
          >
            <option value="all">All warehouses</option>
            {warehousesQuery.data?.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}
              </option>
            ))}
          </Select>
          <label className="flex h-10 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={request.lowStockOnly}
              onChange={(event) => setRequest((current) => ({ ...current, lowStockOnly: event.target.checked, page: 1 }))}
            />
            {t("Low stock only")}
          </label>
        </div>
        {inventoryQuery.isError ? <ErrorState error={inventoryQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={inventoryQuery.data?.data ?? []}
            columns={columns}
            getRowId={(item) => `${item.productId}-${item.variantId ?? "product"}-${item.warehouseId}`}
            isLoading={inventoryQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
          />
          {inventoryQuery.data ? (
            <Pagination
              meta={inventoryQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
        <SectionPanel
          title="Inventory movement history"
          description="Incoming, outgoing, and adjustment events across warehouses."
          icon={History}
          tone="indigo"
        >
          <div className="grid gap-3 p-4">
            {(movementsQuery.data ?? []).map((movement) => {
              const product = productsQuery.data?.find((item) => item.id === movement.productId);
              const warehouse = warehousesQuery.data?.find((item) => item.id === movement.warehouseId);
              return (
                <VisualRow
                  key={movement.id}
                  icon={movement.type === "adjustment" ? SlidersHorizontal : movement.type === "incoming" ? PackageCheck : Warehouse}
                  tone={movement.type === "incoming" ? "teal" : movement.quantity < 0 ? "rose" : "indigo"}
                  title={product?.name ?? movement.productId}
                  description={`${warehouse?.name ?? movement.warehouseId} / ${t(movement.reason)}`}
                  meta={
                    <>
                      <StatusBadge value={movement.type} />
                      <span className={movement.quantity < 0 ? "font-semibold text-danger" : "font-semibold text-success"}>
                        {movement.quantity > 0 ? "+" : ""}
                        {movement.quantity}
                      </span>
                    </>
                  }
                />
              );
            })}
          </div>
        </SectionPanel>
      </div>
      <Dialog open={adjustOpen} title="Stock adjustment" onClose={() => setAdjustOpen(false)}>
        <StockAdjustmentForm
          products={productsQuery.data ?? []}
          warehouses={warehousesQuery.data ?? []}
          actorUserId={user?.id ?? "unknown"}
          pending={mutations.adjustStock.isPending}
          onCancel={() => setAdjustOpen(false)}
          onSubmit={async (input) => {
            await mutations.adjustStock.mutateAsync(input);
            pushToast({ tone: "success", title: "Stock adjusted" });
            setAdjustOpen(false);
          }}
        />
      </Dialog>
    </RouteGuard>
  );
}
