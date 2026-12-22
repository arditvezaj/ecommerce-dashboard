import { z } from "zod";

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  warehouseId: z.string().min(1, "Select a warehouse."),
  quantity: z.number().int().refine((value) => value !== 0, "Quantity cannot be zero."),
  reason: z.enum(["cycle-count", "damage", "incoming-shipment", "return", "manual-correction"]),
  note: z.string().max(300).optional(),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentSchema>;

const optionalText = (max: number) => z.string().trim().max(max, "This text is too long.");

export const supplierFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200, "This text is too long."),
  contactName: optionalText(120),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  phone: optionalText(40),
  address: optionalText(500),
  taxNumber: optionalText(64),
  notes: optionalText(2000),
  active: z.boolean(),
});
export type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export const purchaseOrderFormSchema = z.object({
  supplierId: z.string().min(1, "Select a supplier."),
  warehouseId: z.string().min(1, "Select a warehouse."),
  expectedAt: z.string(),
  notes: optionalText(2000),
});
export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>;

export const stockTransferFormSchema = z
  .object({
    fromWarehouseId: z.string().min(1, "Select a warehouse."),
    toWarehouseId: z.string().min(1, "Select a warehouse."),
    note: optionalText(1000),
  })
  .refine((values) => values.fromWarehouseId !== values.toWarehouseId, {
    message: "Choose two different warehouses.",
    path: ["toWarehouseId"],
  });
export type StockTransferFormValues = z.infer<typeof stockTransferFormSchema>;
