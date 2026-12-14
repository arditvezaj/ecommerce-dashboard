import { z } from "zod";

export const profileFormSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.email("Enter a valid email."),
  avatarUrl: z.string().optional(),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
