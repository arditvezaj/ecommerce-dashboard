import { z } from "zod";

export const productStatusSchema = z.enum(["draft", "active", "archived", "out-of-stock"]);
export const availabilityStatusSchema = z.enum(["available", "backorder", "unavailable"]);

/** Texts per language, e.g. `{ de: { name: "…" } }`. */
export const translationsSchema = z.record(z.string(), z.record(z.string(), z.string().optional()).optional());

export const productFormSchema = z
  .object({
    name: z.string().min(2, "Name is required."),
    slug: z.string().min(2, "Slug is required.").regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and dashes."),
    sku: z.string().min(2, "SKU is required."),
    description: z.string().min(20, "Description should be at least 20 characters."),
    shortDescription: z.string().min(8, "Short description is required."),
    categoryId: z.string().min(1, "Select a category."),
    subcategoryId: z.string().optional(),
    brandId: z.string().min(1, "Select a brand."),
    basePrice: z.number().positive("Base price must be greater than zero."),
    discountPrice: z.number().nonnegative().optional(),
    costPrice: z.number().nonnegative("Cost price must be zero or greater."),
    taxRate: z.number().min(0).max(100, "Tax rate must be between 0 and 100."),
    imageUrls: z.string().min(1, "Add at least one product image URL."),
    variantsText: z.string().optional(),
    barcode: z.string().trim().max(64, "This text is too long."),
    weightGrams: z.number().int("Enter whole grams.").min(0, "Enter whole grams.").nullable(),
    taxClass: z.string().trim().max(40, "This text is too long."),
    translations: translationsSchema,
    stockQuantity: z.number().int().min(0),
    lowStockThreshold: z.number().int().min(0),
    availability: availabilityStatusSchema,
    status: productStatusSchema,
    featured: z.boolean(),
    seoTitle: z.string().min(2, "SEO title is required."),
    seoDescription: z.string().min(10, "SEO description is required."),
  })
  .refine(
    (value) => value.discountPrice === undefined || value.discountPrice < value.basePrice,
    {
      message: "Discount price must be lower than base price.",
      path: ["discountPrice"],
    },
  )
  .refine((value) => value.costPrice <= value.basePrice, {
    message: "Cost price should not exceed base price.",
    path: ["costPrice"],
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;
