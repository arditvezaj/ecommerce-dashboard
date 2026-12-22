import { z } from "zod";

export const dealFormSchema = z
  .object({
    name: z.string().min(2, "Deal name is required."),
    code: z.string().min(3, "Deal code is required.").max(32, "Use a shorter code."),
    description: z.string().min(5, "Description is required.").max(280, "Keep the description shorter."),
    type: z.enum(["percentage", "fixed", "free_shipping"]),
    value: z.number("Discount value must be greater than zero.").min(0, "Discount value must be greater than zero."),
    active: z.boolean(),
    usageLimit: z.number().int().positive().optional(),
    minimumOrderValue: z.number().min(0).optional(),
    perCustomerLimit: z.number().int().positive().optional(),
    firstOrderOnly: z.boolean(),
    productIds: z.array(z.string()),
    categoryIds: z.array(z.string()),
    startsAt: z.string().optional(),
    endsAt: z.string().optional(),
  })
  .superRefine((values, context) => {
    if (values.type !== "free_shipping" && values.value === 0) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message: "Discount value must be greater than zero.",
      });
    }

    if (values.type === "percentage" && values.value > 100) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message: "Percentage deals cannot exceed 100%.",
      });
    }

    if (values.startsAt && values.endsAt && values.startsAt > values.endsAt) {
      context.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End date must be after the start date.",
      });
    }
  });

export type DealFormValues = z.infer<typeof dealFormSchema>;
