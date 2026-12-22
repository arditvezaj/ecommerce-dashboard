import { z } from "zod";

export const giftCardFormSchema = z.object({
  amount: z
    .number("Enter an amount.")
    .min(1, "The amount must be between 1 and 100000.")
    .max(100_000, "The amount must be between 1 and 100000."),
  recipientName: z.string().trim().max(120, "This text is too long."),
  recipientEmail: z.union([z.literal(""), z.email("Enter a valid email.")]),
  message: z.string().trim().max(1000, "This text is too long."),
  expiresAt: z.string(),
});

export type GiftCardFormValues = z.infer<typeof giftCardFormSchema>;
