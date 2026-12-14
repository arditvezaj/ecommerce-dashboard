import { z } from "zod";
import { MODULE_KEYS } from "@/types/permissions";

export const notificationFormSchema = z.object({
  title: z.string().min(2, "Title is required.").max(80, "Use a shorter title."),
  message: z.string().min(5, "Message is required.").max(240, "Use a shorter message."),
  module: z.enum(MODULE_KEYS),
  read: z.boolean(),
});

export type NotificationFormValues = z.infer<typeof notificationFormSchema>;
