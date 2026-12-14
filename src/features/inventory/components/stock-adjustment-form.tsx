"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { stockAdjustmentSchema, type StockAdjustmentFormValues } from "@/schemas/inventory";
import { useAppSettings } from "@/features/settings/hooks/use-app-settings";
import type { StockAdjustmentInput } from "@/services/inventory-service";
import type { Product, Warehouse } from "@/types/domain";

export function StockAdjustmentForm({
  products,
  warehouses,
  actorUserId,
  pending,
  onSubmit,
  onCancel,
}: {
  products: readonly Product[];
  warehouses: readonly Warehouse[];
  actorUserId: string;
  pending?: boolean;
  onSubmit: (input: StockAdjustmentInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const { defaultWarehouseId } = useAppSettings();
  const initialWarehouseId = warehouses.some((warehouse) => warehouse.id === defaultWarehouseId)
    ? defaultWarehouseId
    : warehouses[0]?.id ?? "";
  const form = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      productId: products[0]?.id ?? "",
      variantId: products[0]?.variants[0]?.id ?? "",
      warehouseId: initialWarehouseId,
      quantity: 0,
      reason: "manual-correction",
      note: "",
    },
  });
  const productId = useWatch({ control: form.control, name: "productId" });
  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productId),
    [productId, products],
  );

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          ...values,
          variantId: values.variantId || undefined,
          note: values.note || undefined,
          actorUserId,
        }),
      )}
    >
      <FormField label="Product" htmlFor="productId" error={form.formState.errors.productId?.message}>
        <Select id="productId" {...form.register("productId")}>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label="Variant" htmlFor="variantId" error={form.formState.errors.variantId?.message}>
        <Select id="variantId" {...form.register("variantId")}>
          <option value="">Product-level stock</option>
          {selectedProduct?.variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {variant.name} / {variant.sku}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label="Warehouse" htmlFor="warehouseId" error={form.formState.errors.warehouseId?.message}>
        <Select id="warehouseId" {...form.register("warehouseId")}>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label="Quantity adjustment" htmlFor="quantity" error={form.formState.errors.quantity?.message}>
        <Input id="quantity" type="number" {...form.register("quantity", { valueAsNumber: true })} />
      </FormField>
      <FormField label="Reason" htmlFor="reason" error={form.formState.errors.reason?.message}>
        <Select id="reason" {...form.register("reason")}>
          <option value="cycle-count">Cycle count</option>
          <option value="damage">Damage</option>
          <option value="incoming-shipment">Incoming shipment</option>
          <option value="return">Return</option>
          <option value="manual-correction">Manual correction</option>
        </Select>
      </FormField>
      <FormField label="Internal note" htmlFor="note" error={form.formState.errors.note?.message}>
        <Textarea id="note" {...form.register("note")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Adjusting..." : "Apply adjustment"}
        </Button>
      </div>
    </form>
  );
}
