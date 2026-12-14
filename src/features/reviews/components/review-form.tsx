"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { reviewFormSchema, type ReviewFormValues } from "@/schemas/review";
import type { UpsertReviewInput } from "@/services/reviews-service";
import type { Product, Review } from "@/types/domain";

const reviewToFormValues = (review?: Review): ReviewFormValues => ({
  productId: review?.productId ?? "",
  authorName: review?.authorName ?? "",
  rating: review?.rating ?? 5,
  status: review?.status ?? "pending",
  comment: review?.comment ?? "",
});

const valuesToReviewInput = (
  values: ReviewFormValues,
  products: readonly Product[],
  fallbackReview?: Review,
): UpsertReviewInput => {
  const product = products.find((item) => item.id === values.productId);

  return {
    productId: values.productId,
    productName: product?.name ?? fallbackReview?.productName ?? "Unknown product",
    authorName: values.authorName,
    rating: values.rating,
    status: values.status,
    comment: values.comment,
  };
};

export function ReviewForm({
  review,
  products,
  pending,
  onSubmit,
  onCancel,
}: {
  review?: Review;
  products: readonly Product[];
  pending?: boolean;
  onSubmit: (input: UpsertReviewInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: reviewToFormValues(review),
  });

  useUnsavedChanges(form.formState.isDirty && !form.formState.isSubmitting);

  useEffect(() => {
    form.reset(reviewToFormValues(review));
  }, [form, review]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(valuesToReviewInput(values, products, review));
    form.reset(values);
  });

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Product" htmlFor="productId" error={form.formState.errors.productId?.message}>
          <Select id="productId" {...form.register("productId")}>
            <option value="">Select product</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Author" htmlFor="authorName" error={form.formState.errors.authorName?.message}>
          <Input id="authorName" {...form.register("authorName")} />
        </FormField>
        <FormField label="Rating" htmlFor="rating" error={form.formState.errors.rating?.message}>
          <Select id="rating" {...form.register("rating", { valueAsNumber: true })}>
            <option value={5}>5 stars</option>
            <option value={4}>4 stars</option>
            <option value={3}>3 stars</option>
            <option value={2}>2 stars</option>
            <option value={1}>1 star</option>
          </Select>
        </FormField>
        <FormField label="Status" htmlFor="status" error={form.formState.errors.status?.message}>
          <Select id="status" {...form.register("status")}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
        </FormField>
      </div>
      <FormField label="Comment" htmlFor="comment" error={form.formState.errors.comment?.message}>
        <Textarea id="comment" {...form.register("comment")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || form.formState.isSubmitting}>
          {pending || form.formState.isSubmitting ? "Saving..." : review ? "Save review" : "Create review"}
        </Button>
      </div>
    </form>
  );
}
