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
