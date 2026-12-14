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
