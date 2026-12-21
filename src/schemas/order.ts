import { z } from "zod";

export const orderStatusUpdateSchema = z.object({
  status: z.enum(["pending", "delivered", "cancelled", "refunded"]),
  internalNotes: z.string().max(1000).optional(),
});

export type OrderStatusUpdateValues = z.infer<typeof orderStatusUpdateSchema>;

/** Mirrors the API's RefundRequestDto: the reason is required (3-1000 characters). */
export const refundRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Give a reason of at least 3 characters.")
    .max(1000, "Keep the reason under 1000 characters."),
});

export type RefundRequestValues = z.infer<typeof refundRequestSchema>;

/** Optional note for the requester when a manager declines a refund request. */
export const declineRefundRequestSchema = z.object({
  note: z.string().trim().max(2000, "Keep the note under 2000 characters.").optional(),
});

export type DeclineRefundRequestValues = z.infer<typeof declineRefundRequestSchema>;
