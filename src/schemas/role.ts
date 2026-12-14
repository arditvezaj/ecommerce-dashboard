import { z } from "zod";
import { MODULE_KEYS, PERMISSION_ACTIONS } from "@/types/permissions";

export const roleFormSchema = z.object({
  name: z.string().min(2, "Name is required."),
  description: z.string().min(8, "Description is required."),
  permissions: z.record(
    z.enum(MODULE_KEYS),
    z.array(z.enum(PERMISSION_ACTIONS)),
  ),
});

export type RoleFormValues = z.infer<typeof roleFormSchema>;
