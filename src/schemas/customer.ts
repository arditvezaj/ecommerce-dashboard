import { z } from "zod";

export const customerFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(200),
  phone: z.string().trim().max(50, "Phone is too long."),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
