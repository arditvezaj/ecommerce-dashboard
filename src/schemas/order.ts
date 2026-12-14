import { z } from "zod";

export const orderStatusUpdateSchema = z.object({
  status: z.enum(["pending", "delivered", "cancelled", "refunded"]),
  internalNotes: z.string().max(1000).optional(),
});

export type OrderStatusUpdateValues = z.infer<typeof orderStatusUpdateSchema>;
