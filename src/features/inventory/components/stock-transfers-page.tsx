"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { LinkButton } from "@/components/shared/link-button";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { linesAreValid, ProductLinesEditor, type ProductLine } from "@/components/shared/product-lines";
import { RouteGuard } from "@/components/shared/route-guard";
import { isOpenWarehouse, useWarehouses } from "@/features/inventory/hooks/use-inventory";
import { useCreateTransfer, useStockTransfers } from "@/features/inventory/hooks/use-stock-operations";
import { useI18n } from "@/i18n/i18n-provider";
import { formatDateTime } from "@/lib/utils";
import { stockTransferFormSchema, type StockTransferFormValues } from "@/schemas/inventory";
import type { CreateTransferInput } from "@/services/stock-service";
import { useToastStore } from "@/stores/toast-store";
import type { PageRequest } from "@/types/api";
import type { StockTransfer, Warehouse } from "@/types/domain";

const MAX_QUANTITY = 1_000_000;

function TransferForm({
  warehouses,
  pending,
  onSubmit,
  onCancel,
}: {
  warehouses: readonly Warehouse[];
  pending: boolean;
  onSubmit: (input: CreateTransferInput) => void;
  onCancel: () => void;
}) {
  const form = useForm<StockTransferFormValues>({
    resolver: zodResolver(stockTransferFormSchema),
    defaultValues: { fromWarehouseId: "", toWarehouseId: "", note: "" },
  });
  const [lines, setLines] = useState<ProductLine[]>([]);
  const errors = form.formState.errors;
  const options = warehouses.map((warehouse) => (
    <option key={warehouse.id} value={warehouse.id}>
      {warehouse.name}
    </option>
  ));

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          fromWarehouseId: values.fromWarehouseId,
          toWarehouseId: values.toWarehouseId,
          note: values.note || undefined,
          items: lines.map((line) => ({
            productId: line.productId,
            variantId: line.variantId ?? undefined,
            quantity: line.quantity,
          })),
        }),
      )}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="From warehouse" htmlFor="transfer-from" error={errors.fromWarehouseId?.message}>
          <Select id="transfer-from" {...form.register("fromWarehouseId")}>
            <option value="">Select a warehouse.</option>
            {options}
          </Select>
        </FormField>
        <FormField label="To warehouse" htmlFor="transfer-to" error={errors.toWarehouseId?.message}>
          <Select id="transfer-to" {...form.register("toWarehouseId")}>
            <option value="">Select a warehouse.</option>
            {options}
          </Select>
        </FormField>
      </div>
      <ProductLinesEditor
        lines={lines}
        onChange={setLines}
        maxQuantity={MAX_QUANTITY}
        disabled={pending}
        searchId="transfer-product"
      />
      <FormField label="Note (optional)" htmlFor="transfer-note" error={errors.note?.message}>
        <Textarea id="transfer-note" {...form.register("note")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !linesAreValid(lines, MAX_QUANTITY)}>
          {pending ? "Saving..." : "Move stock"}
        </Button>
      </div>
    </form>
  );
}

export function StockTransfersPage() {
  const { t } = useI18n();
  const [request, setRequest] = useState<PageRequest>({ page: 1, pageSize: 10 });
  const [formOpen, setFormOpen] = useState(false);
  const transfersQuery = useStockTransfers(request);
  const warehousesQuery = useWarehouses();
  const createTransfer = useCreateTransfer();
  const pushToast = useToastStore((state) => state.pushToast);

  const columns = useMemo<readonly DataTableColumn<StockTransfer, string>[]>(
    () => [
      {
        id: "number",
        header: "Transfer",
        cell: (transfer) => (
          <div>
            <p className="font-medium">{transfer.number}</p>
            <p className="text-xs text-muted-foreground">{formatDateTime(transfer.createdAt)}</p>
          </div>
        ),
      },
      {
        id: "route",
        header: "Warehouses",
        cell: (transfer) => (
          <span className="inline-flex items-center gap-2">
            {transfer.fromWarehouseName}
            <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden />
            {transfer.toWarehouseName}
          </span>
        ),
      },
      {
        id: "items",
        header: "Items",
        cell: (transfer) => (
          <ul className="space-y-0.5 text-sm">
            {transfer.items.map((item) => (
              <li key={item.id}>
                {item.quantity} x {item.name} <span className="text-xs text-muted-foreground">{item.sku}</span>
              </li>
            ))}
          </ul>
        ),
      },
      { id: "note", header: "Note", cell: (transfer) => transfer.note ?? "" },
    ],
    [],
  );

  return (
    <RouteGuard module="inventory" action="view">
      <PageHeader
        title="Stock transfers"
        description="Move stock between warehouses. What the shop can sell stays the same."
        actions={
          <>
            <LinkButton href="/inventory">
              <ArrowLeft className="h-4 w-4" />
              {t("Back to inventory")}
            </LinkButton>
            <PermissionGate module="inventory" action="update">
              <Button type="button" onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" />
                New transfer
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        {transfersQuery.isError ? <ErrorState error={transfersQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={transfersQuery.data?.data ?? []}
            columns={columns}
            getRowId={(transfer) => transfer.id}
            isLoading={transfersQuery.isLoading}
          />
          {transfersQuery.data ? (
            <Pagination
              meta={transfersQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog open={formOpen} title="New transfer" onClose={() => setFormOpen(false)}>
        {formOpen ? (
          <TransferForm
            warehouses={(warehousesQuery.data ?? []).filter(isOpenWarehouse)}
            pending={createTransfer.isPending}
            onCancel={() => setFormOpen(false)}
            onSubmit={(input) =>
              createTransfer.mutate(input, {
                onSuccess: () => {
                  pushToast({ tone: "success", title: "Stock moved" });
                  setFormOpen(false);
                },
              })
            }
          />
        ) : null}
      </Dialog>
    </RouteGuard>
  );
}
