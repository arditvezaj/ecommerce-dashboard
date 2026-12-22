import { z } from "zod";

export const orderStatusUpdateSchema = z.object({
  status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled", "refunded"]),
  internalNotes: z.string().max(1000).optional(),
  /** With "delivered": the cash was collected. */
  paymentReceived: z.boolean(),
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

const optionalText = (max: number) => z.string().trim().max(max, "This text is too long.");

export const markPaidSchema = z.object({
  reference: optionalText(200),
  note: optionalText(1000),
});
export type MarkPaidValues = z.infer<typeof markPaidSchema>;

export const approveOrderSchema = z.object({ note: optionalText(1000) });
export type ApproveOrderValues = z.infer<typeof approveOrderSchema>;

export const trackingSchema = z.object({
  carrier: optionalText(100),
  trackingNumber: optionalText(100),
  trackingUrl: optionalText(500).refine((value) => !value || /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(value), {
    message: "Enter a link that starts with http:// or https://.",
  }),
  note: optionalText(1000),
});
export type TrackingValues = z.infer<typeof trackingSchema>;

export const shipmentUpdateSchema = trackingSchema.extend({
  status: z.enum(["shipped", "delivered", "failed"]),
});
export type ShipmentUpdateValues = z.infer<typeof shipmentUpdateSchema>;

/** Mirrors the API's CheckoutAddressDto. */
export const orderAddressSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120, "This text is too long."),
  phone: optionalText(40),
  line1: z.string().trim().min(1, "Address is required.").max(200, "This text is too long."),
  line2: optionalText(200),
  city: z.string().trim().min(1, "City is required.").max(120, "This text is too long."),
  region: optionalText(120),
  postalCode: optionalText(20),
  country: z.string().trim().min(2, "Select a country.").max(56, "Select a country."),
});
export type OrderAddressValues = z.infer<typeof orderAddressSchema>;

/** An order taken by phone or at the counter. */
export const createOrderSchema = z
  .object({
    customerMode: z.enum(["customer", "contact"]),
    customerId: z.string(),
    name: optionalText(120),
    email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
    phone: optionalText(40),
    shippingAddress: orderAddressSchema,
    shippingMethodId: z.string().min(1, "Select a delivery method."),
    paymentMethodId: z.string().min(1, "Select a payment method."),
    couponCode: optionalText(64),
    note: optionalText(1000),
  })
  .superRefine((values, context) => {
    if (values.customerMode === "customer" && !values.customerId) {
      context.addIssue({ code: "custom", path: ["customerId"], message: "Select a customer." });
    }
    if (values.customerMode === "contact" && !values.name) {
      context.addIssue({ code: "custom", path: ["name"], message: "Name is required." });
    }
  });
export type CreateOrderValues = z.infer<typeof createOrderSchema>;
