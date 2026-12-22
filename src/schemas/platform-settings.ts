import { z } from "zod";

export const taxRuleFormSchema = z.object({
  name: z.string().min(2, "Tax name is required."),
  region: z.string(),
  country: z.string(),
  taxClass: z.string().trim().min(1, "Enter a tax class.").max(40, "This text is too long."),
  rate: z.number().min(0, "Rate cannot be negative.").max(100, "Tax rate must be between 0 and 100."),
  active: z.boolean(),
});

export const shippingMethodFormSchema = z.object({
  name: z.string().min(2, "Transport method name is required."),
  price: z.number().min(0, "Price cannot be negative."),
  active: z.boolean(),
  estimatedDays: z.string().min(1, "Estimated delivery time is required."),
});

export const paymentMethodFormSchema = z.object({
  name: z.string().min(2, "Payment method name is required."),
  provider: z.string().min(2, "Provider is required."),
  active: z.boolean(),
});

const wholeGrams = z.number("Enter whole grams.").int("Enter whole grams.").min(0, "Enter whole grams.").nullable();

export const shippingZoneFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120, "This text is too long."),
  countries: z.array(z.string()).min(1, "Add at least one country."),
  cities: z.string(),
  active: z.boolean(),
  rates: z
    .array(
      z
        .object({
          shippingMethodId: z.string().min(1, "Select a transport method."),
          price: z.number("Price cannot be negative.").min(0, "Price cannot be negative."),
          minWeightGrams: wholeGrams,
          maxWeightGrams: wholeGrams,
          estimatedDays: z.string().trim().max(60, "This text is too long."),
        })
        .refine((rate) => rate.maxWeightGrams === null || rate.maxWeightGrams > (rate.minWeightGrams ?? 0), {
          path: ["maxWeightGrams"],
          message: "This weight must be higher than the first one.",
        }),
    )
    .max(200),
});

export type ShippingZoneFormValues = z.infer<typeof shippingZoneFormSchema>;
export type TaxRuleFormValues = z.infer<typeof taxRuleFormSchema>;
export type ShippingMethodFormValues = z.infer<typeof shippingMethodFormSchema>;
export type PaymentMethodFormValues = z.infer<typeof paymentMethodFormSchema>;
