import { z } from "zod";

export const userFormSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.email("Enter a valid email."),
  roleId: z.string().min(1, "Select a role."),
  accountStatus: z.enum(["active", "suspended", "deactivated"]),
});

export type UserFormValues = z.infer<typeof userFormSchema>;
