import { z } from "zod";

export const settingsFormSchema = z.object({
  storeName: z.string().min(2, "Store name is required."),
  storeDescription: z.string().min(5, "Store description is required.").max(240, "Use a shorter description."),
  storeLogoUrl: z.string().optional(),
  storefrontUrl: z.string().optional(),
  supportEmail: z.email("Enter a valid email."),
  defaultCurrency: z.enum(["USD", "EUR", "HUF"]),
  defaultWarehouseId: z.string().min(1, "Select a warehouse."),
  orderApprovalThreshold: z.number().min(0),
  lowStockDigestEnabled: z.boolean(),
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

const wholeNumber = (minimum: number, maximum: number, message: string) =>
  z.number(message).int(message).min(minimum, message).max(maximum, message);

export const storeRulesFormSchema = z.object({
  taxMode: z.enum(["PRODUCT", "DESTINATION"]),
  returnWindowDays: wholeNumber(0, 365, "Enter a whole number from 0 to 365."),
  abandonedCartEnabled: z.boolean(),
  abandonedCartHours: wholeNumber(1, 720, "Enter a whole number from 1 to 720."),
  loyaltyEnabled: z.boolean(),
  loyaltyPointsPerUnit: wholeNumber(0, 1000, "Enter a whole number from 0 to 1000."),
  loyaltyPointValue: z
    .number("Enter a value from 0 to 1000 with at most 4 decimals.")
    .min(0, "Enter a value from 0 to 1000 with at most 4 decimals.")
    .max(1000, "Enter a value from 0 to 1000 with at most 4 decimals.")
    .refine((value) => Number(value.toFixed(4)) === value, "Enter a value from 0 to 1000 with at most 4 decimals."),
  referralPoints: wholeNumber(0, 1_000_000, "Enter a whole number from 0 to 1000000."),
});

export type StoreRulesFormValues = z.infer<typeof storeRulesFormSchema>;
