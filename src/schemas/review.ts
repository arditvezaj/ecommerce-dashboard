import { z } from "zod";

export const reviewFormSchema = z.object({
  productId: z.string().min(1, "Select a product."),
  authorName: z.string().min(2, "Author name is required."),
  rating: z.number().int().min(1, "Choose at least one star.").max(5, "Ratings stop at five stars."),
  status: z.enum(["pending", "approved", "rejected"]),
  comment: z.string().min(5, "Review comment is required.").max(600, "Keep the review concise."),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
