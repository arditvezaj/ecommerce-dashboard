import { z } from "zod";
import { translationsSchema } from "@/schemas/product";

export const faqFormSchema = z.object({
  question: z.string().trim().min(1, "Enter a question.").max(300, "This text is too long."),
  answer: z.string().trim().min(1, "Enter an answer.").max(10_000, "This text is too long."),
  topic: z.string().trim().max(100, "This text is too long."),
  displayOrder: z.number("Enter a whole number.").int("Enter a whole number.").min(0, "Enter a whole number."),
  active: z.boolean(),
  translations: translationsSchema,
});

export const contentPageFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .max(60, "This text is too long.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, digits and single hyphens."),
  title: z.string().trim().min(1, "Enter a title.").max(200, "This text is too long."),
  body: z.string().max(200_000, "This text is too long."),
  published: z.boolean(),
  translations: translationsSchema,
});

export type FaqFormValues = z.infer<typeof faqFormSchema>;
export type ContentPageFormValues = z.infer<typeof contentPageFormSchema>;
