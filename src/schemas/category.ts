import { z } from "zod";
import { translationsSchema } from "@/schemas/product";

const imageSourceSchema = z
  .string()
  .refine(
    (value) =>
      !value ||
      value.startsWith("/") ||
      value.startsWith("data:image/") ||
      /^https?:\/\//.test(value),
    "Upload an image or enter a valid image URL.",
  );

export const categoryFormSchema = z.object({
  parentId: z.string().optional(),
  name: z.string().min(2, "Name is required."),
  slug: z.string().min(2, "Slug is required.").regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and dashes."),
  description: z.string().min(8, "Description is required."),
  imageUrl: imageSourceSchema.optional().or(z.literal("")),
  active: z.boolean(),
  displayOrder: z.number().int().min(0),
  translations: translationsSchema,
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const brandFormSchema = z.object({
  name: z.string().min(2, "Name is required."),
  slug: z.string().min(2, "Slug is required.").regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and dashes."),
  description: z.string().min(8, "Description is required."),
  active: z.boolean(),
  displayOrder: z.number().int().min(0),
});

export type BrandFormValues = z.infer<typeof brandFormSchema>;
