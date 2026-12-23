"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { linesAreValid, ProductLinesEditor, type ProductLine } from "@/components/shared/product-lines";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { isOpenWarehouse, useWarehouses } from "@/features/inventory/hooks/use-inventory";
import {
  usePurchaseOrder,
  usePurchaseOrderMutations,
  usePurchaseOrders,
  useSuppliers,
} from "@/features/inventory/hooks/use-stock-operations";
import { useAppSettings, useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { useI18n } from "@/i18n/i18n-provider";
import { formatDate } from "@/lib/utils";
import { purchaseOrderFormSchema, type PurchaseOrderFormValues } from "@/schemas/inventory";
import type {
  PurchaseOrderListRequest,
  ReceivePurchaseOrderInput,
  SupplierListRequest,
  UpsertPurchaseOrderInput,
} from "@/services/stock-service";
import { useToastStore } from "@/stores/toast-store";
import type { EntityId, PurchaseOrder, PurchaseOrderStatus, Supplier, Warehouse } from "@/types/domain";

const MAX_QUANTITY = 1_000_000;

const statusFilters: Array<{ value: PurchaseOrderStatus | "all"; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "ordered", label: "Ordered" },
  { value: "partially_received", label: "Partly received" },
  { value: "received", label: "Received" },
  { value: "cancelled", label: "Cancelled" },
];

const suppliersRequest: SupplierListRequest = {
  page: 1,
  pageSize: 100,
  active: "all",
  sort: { field: "name", direction: "asc" },
};

function PurchaseOrderForm({
  order,
  suppliers,
  warehouses,
  pending,
  onSubmit,
  onCancel,
}: {
  order?: PurchaseOrder;
  suppliers: readonly Supplier[];
  warehouses: readonly Warehouse[];
  pending: boolean;
  onSubmit: (input: UpsertPurchaseOrderInput) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();
  const { defaultWarehouseId } = useAppSettings();
  const form = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(purchaseOrderFormSchema),
    defaultValues: {
      supplierId: order?.supplierId ?? "",
      warehouseId:
        order?.warehouseId ??
        (warehouses.some((warehouse) => warehouse.id === defaultWarehouseId) ? defaultWarehouseId : ""),
      expectedAt: order?.expectedAt?.slice(0, 10) ?? "",
      notes: order?.notes ?? "",
    },
  });
  const [lines, setLines] = useState<ProductLine[]>(() =>
    (order?.items ?? []).map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      unitCost: item.unitCost,
    })),
  );
  const errors = form.formState.errors;
  const valid =
    linesAreValid(lines, MAX_QUANTITY) &&
    lines.every((line) => line.unitCost !== undefined && line.unitCost >= 0);
  const total = lines.reduce((sum, line) => sum + (line.quantity || 0) * (line.unitCost || 0), 0);

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          supplierId: values.supplierId,
          warehouseId: values.warehouseId,
          expectedAt: values.expectedAt || null,
          notes: values.notes || null,
          items: lines.map((line) => ({
            productId: line.productId,
            variantId: line.variantId ?? undefined,
            quantity: line.quantity,
            unitCost: line.unitCost ?? 0,
          })),
        }),
      )}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <FormField label="Supplier" htmlFor="po-supplier" error={errors.supplierId?.message}>
          <Select id="po-supplier" {...form.register("supplierId")}>
            <option value="">Select a supplier.</option>
            {suppliers
              .filter((supplier) => supplier.active || supplier.id === order?.supplierId)
              .map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
          </Select>
        </FormField>
        <FormField label="Deliver to" htmlFor="po-warehouse" error={errors.warehouseId?.message}>
          <Select id="po-warehouse" {...form.register("warehouseId")}>
            <option value="">Select a warehouse.</option>
            {warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Expected on" htmlFor="po-expected" error={errors.expectedAt?.message}>
          <Input id="po-expected" type="date" {...form.register("expectedAt")} />
        </FormField>
      </div>
      <ProductLinesEditor
        lines={lines}
        onChange={setLines}
        withCost
        maxQuantity={MAX_QUANTITY}
        disabled={pending}
        searchId="po-product"
      />
      <p className="text-right text-sm">
        {t("Total")}: <strong>{formatCurrency(total)}</strong>
      </p>
      <FormField label="Notes" htmlFor="po-notes" error={errors.notes?.message}>
        <Textarea id="po-notes" {...form.register("notes")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !valid}>
          {pending ? "Saving..." : "Save draft"}
        </Button>
      </div>
    </form>
  );
}

function ReceiveForm({
  order,
  pending,
  onSubmit,
  onCancel,
}: {
  order: PurchaseOrder;
  pending: boolean;
  onSubmit: (input: ReceivePurchaseOrderInput) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const open = order.items.filter((item) => item.quantity > item.receivedQuantity);
  const [quantities, setQuantities] = useState<Record<EntityId, number>>(() =>
    Object.fromEntries(open.map((item) => [item.id, item.quantity - item.receivedQuantity])),
  );
  const [updateCostPrices, setUpdateCostPrices] = useState(false);
  const items = open
    .filter((item) => quantities[item.id] > 0)
    .map((item) => ({ itemId: item.id, quantity: quantities[item.id] }));

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ items, updateCostPrices });
      }}
    >
      <ul className="space-y-2">
        {open.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {item.sku} · {t("Expected")}: {item.quantity - item.receivedQuantity}
              </p>
            </div>
            <Input
              type="number"
              min={0}
              max={item.quantity - item.receivedQuantity}
              step={1}
              required
              className="h-9 w-24"
              aria-label={`${t("Received quantity")}: ${item.name}`}
              value={Number.isNaN(quantities[item.id]) ? "" : quantities[item.id]}
              disabled={pending}
              onChange={(event) => setQuantities({ ...quantities, [item.id]: event.target.valueAsNumber })}
            />
          </li>
        ))}
      </ul>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={updateCostPrices} onChange={(event) => setUpdateCostPrices(event.target.checked)} />
        {t("Use these unit costs as the products' new cost price")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !items.length}>
          {pending ? "Saving..." : "Add to stock"}
        </Button>
      </div>
    </form>
  );
}

function PurchaseOrderDialog({
  orderId,
  warehouses,
  onEdit,
  onClose,
}: {
  orderId: EntityId;
  warehouses: readonly Warehouse[];
  onEdit: (order: PurchaseOrder) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const orderQuery = usePurchaseOrder(orderId);
  const mutations = usePurchaseOrderMutations();
  const canUpdate = useCan("inventory", "update");
  const formatCurrency = useCurrencyFormatter();
  const pushToast = useToastStore((state) => state.pushToast);
  const [step, setStep] = useState<"order" | "receive" | "cancel" | null>(null);
  const order = orderQuery.data;
  const finished = (title: string) => ({
    onSuccess: () => {
      setStep(null);
      pushToast({ tone: "success", title });
    },
  });

  return (
    <>
      <Dialog open title={order?.number ?? "Purchase order"} onClose={onClose}>
        {orderQuery.isError ? <ErrorState error={orderQuery.error} /> : null}
        {orderQuery.isLoading ? <Skeleton className="h-56 w-full" /> : null}
        {order ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
              <div className="space-y-0.5">
                <p className="font-medium">{order.supplier.name}</p>
                <p className="text-muted-foreground">
                  {t("Deliver to")}:{" "}
                  {warehouses.find((warehouse) => warehouse.id === order.warehouseId)?.name ?? t("Unknown")}
                </p>
                {order.expectedAt ? (
                  <p className="text-muted-foreground">
                    {t("Expected on")}: {formatDate(order.expectedAt)}
                  </p>
                ) : null}
              </div>
              <StatusBadge value={order.status} />
            </div>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">{t("Product")}</th>
                    <th className="px-3 py-2 text-right">{t("Received")}</th>
                    <th className="px-3 py-2 text-right">{t("Unit cost")}</th>
                    <th className="px-3 py-2 text-right">{t("Total")}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.sku}</p>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {item.receivedQuantity} / {item.quantity}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.unitCost)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-right text-sm">
              {t("Total")}: <strong>{formatCurrency(order.total)}</strong>
            </p>
            {order.notes ? <p className="whitespace-pre-line rounded-lg bg-muted/40 p-3 text-sm">{order.notes}</p> : null}
            {canUpdate && order.status !== "received" && order.status !== "cancelled" ? (
              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                  onClick={() => setStep("cancel")}
                >
                  Cancel order
                </Button>
                {order.status === "draft" ? (
                  <>
                    <Button type="button" variant="outline" onClick={() => onEdit(order)}>
                      Edit
                    </Button>
                    <Button type="button" onClick={() => setStep("order")}>
                      Mark as ordered
                    </Button>
                  </>
                ) : (
                  <Button type="button" onClick={() => setStep("receive")}>
                    Receive goods
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
      <Dialog open={Boolean(order) && step === "receive"} title="Receive goods" onClose={() => setStep(null)} className="max-w-xl">
        {order && step === "receive" ? (
          <ReceiveForm
            order={order}
            pending={mutations.receive.isPending}
            onCancel={() => setStep(null)}
            onSubmit={(input) => mutations.receive.mutate({ id: order.id, input }, finished("Goods received"))}
          />
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={step === "order"}
        title="Mark as ordered"
        description="The items count as incoming stock, and the order can no longer be edited."
        confirmLabel="Mark as ordered"
        pending={mutations.order.isPending}
        onClose={() => setStep(null)}
        onConfirm={() => mutations.order.mutate(orderId, finished("Purchase order placed"))}
      />
      <ConfirmDialog
        open={step === "cancel"}
        title="Cancel purchase order"
        description="Nothing more is expected from this order. Goods already received stay in stock."
        confirmLabel="Cancel order"
        destructive
        pending={mutations.cancel.isPending}
        onClose={() => setStep(null)}
        onConfirm={() => mutations.cancel.mutate(orderId, finished("Purchase order cancelled"))}
      />
    </>
  );
}

export function PurchaseOrdersPage() {
  const formatCurrency = useCurrencyFormatter();
  const { t } = useI18n();
  const [request, setRequest] = useState<PurchaseOrderListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    status: "all",
    supplierId: "all",
  });
  const [selectedId, setSelectedId] = useState<EntityId | null>(null);
  const [form, setForm] = useState<{ order?: PurchaseOrder } | null>(null);
  const ordersQuery = usePurchaseOrders(request);
  const suppliersQuery = useSuppliers(suppliersRequest);
  const warehousesQuery = useWarehouses();
  const mutations = usePurchaseOrderMutations();
  const pushToast = useToastStore((state) => state.pushToast);

  const columns = useMemo<readonly DataTableColumn<PurchaseOrder, string>[]>(
    () => [
      {
        id: "number",
        header: "Purchase order",
        cell: (order) => (
          <div>
            <p className="font-medium">{order.number}</p>
            <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
          </div>
        ),
      },
      { id: "supplier", header: "Supplier", cell: (order) => order.supplier.name },
      { id: "status", header: "Status", cell: (order) => <StatusBadge value={order.status} /> },
      {
        id: "expected",
        header: "Expected on",
        cell: (order) => (order.expectedAt ? formatDate(order.expectedAt) : "–"),
      },
      { id: "total", header: "Total", cell: (order) => formatCurrency(order.total) },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (order) => (
          <Button type="button" variant="outline" size="sm" onClick={() => setSelectedId(order.id)}>
            <Eye className="h-4 w-4" />
            Details
          </Button>
        ),
      },
    ],
    [formatCurrency],
  );

  const save = (input: UpsertPurchaseOrderInput) => {
    const onSuccess = (order: PurchaseOrder) => {
      pushToast({ tone: "success", title: "Purchase order saved" });
      setForm(null);
      setSelectedId(order.id);
    };
    if (form?.order) {
      mutations.update.mutate({ id: form.order.id, input }, { onSuccess });
    } else {
      mutations.create.mutate(input, { onSuccess });
    }
  };

  return (
    <RouteGuard module="inventory" action="view">
      <PageHeader
        title="Purchase orders"
        description="Order goods from suppliers and add them to stock when they arrive."
        actions={
          <>
            <LinkButton href="/inventory">
              <ArrowLeft className="h-4 w-4" />
              {t("Back to inventory")}
            </LinkButton>
            <PermissionGate module="inventory" action="create">
              <Button type="button" onClick={() => setForm({})}>
                <Plus className="h-4 w-4" />
                New purchase order
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-[minmax(220px,1fr)_minmax(200px,auto)_minmax(220px,auto)]">
          <Input
            placeholder="Search purchase orders..."
            aria-label="Search purchase orders..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            aria-label="Filter by status"
            value={request.status}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                status: event.target.value as PurchaseOrderListRequest["status"],
                page: 1,
              }))
            }
          >
            {statusFilters.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by supplier"
            value={request.supplierId}
            onChange={(event) => setRequest((current) => ({ ...current, supplierId: event.target.value, page: 1 }))}
          >
            <option value="all">All suppliers</option>
            {suppliersQuery.data?.data.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.name}
              </option>
            ))}
          </Select>
        </div>
        {ordersQuery.isError ? <ErrorState error={ordersQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={ordersQuery.data?.data ?? []}
            columns={columns}
            getRowId={(order) => order.id}
            isLoading={ordersQuery.isLoading}
          />
          {ordersQuery.data ? (
            <Pagination
              meta={ordersQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      {selectedId ? (
        <PurchaseOrderDialog
          key={selectedId}
          orderId={selectedId}
          warehouses={warehousesQuery.data ?? []}
          onClose={() => setSelectedId(null)}
          onEdit={(order) => {
            setSelectedId(null);
            setForm({ order });
          }}
        />
      ) : null}
      <Dialog
        open={Boolean(form)}
        title={form?.order ? "Edit purchase order" : "New purchase order"}
        description="Saved as a draft until you mark it as ordered."
        onClose={() => setForm(null)}
      >
        {form && warehousesQuery.data && suppliersQuery.data ? (
          <PurchaseOrderForm
            order={form.order}
            suppliers={suppliersQuery.data.data}
            warehouses={warehousesQuery.data.filter(isOpenWarehouse)}
            pending={mutations.create.isPending || mutations.update.isPending}
            onSubmit={save}
            onCancel={() => setForm(null)}
          />
        ) : (
          <Skeleton className="h-56 w-full" />
        )}
      </Dialog>
    </RouteGuard>
  );
}
