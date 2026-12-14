import { z } from "zod";

export const taxRuleFormSchema = z.object({
  name: z.string().min(2, "Tax name is required."),
  region: z.string().min(2, "Region is required."),
  rate: z.number().min(0, "Rate cannot be negative.").max(1, "Use decimal rates such as 0.08."),
  active: z.boolean(),
});

export const shippingMethodFormSchema = z.object({
  name: z.string().min(2, "Transport method name is required."),
  price: z.number().min(0, "Price cannot be negative."),
  active: z.boolean(),
  estimatedDays: z.string().min(2, "Estimated delivery time is required."),
});

export const paymentMethodFormSchema = z.object({
  name: z.string().min(2, "Payment method name is required."),
  provider: z.string().min(2, "Provider is required."),
  active: z.boolean(),
});

export type TaxRuleFormValues = z.infer<typeof taxRuleFormSchema>;
export type ShippingMethodFormValues = z.infer<typeof shippingMethodFormSchema>;
export type PaymentMethodFormValues = z.infer<typeof paymentMethodFormSchema>;
