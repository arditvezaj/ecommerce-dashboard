"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  reviewsService,
  type ReviewListRequest,
  type ReviewStatus,
  type UpsertReviewInput,
} from "@/services/reviews-service";
import type { EntityId } from "@/types/domain";

export function useReviews(request: ReviewListRequest) {
  return useQuery({
    queryKey: queryKeys.reviews.list(request),
    queryFn: () => reviewsService.list(request),
  });
}

export function useReviewMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.reviews.lists() });
    queryClient.invalidateQueries({ queryKey: queryKeys.settings.overview() });
  };

  return {
    createReview: useMutation({
      mutationFn: (input: UpsertReviewInput) => reviewsService.create(input),
      onSuccess: invalidate,
    }),
    updateReview: useMutation({
      mutationFn: ({ reviewId, input }: { reviewId: EntityId; input: UpsertReviewInput }) =>
        reviewsService.update(reviewId, input),
      onSuccess: invalidate,
    }),
    setReviewStatus: useMutation({
      mutationFn: ({ reviewId, status }: { reviewId: EntityId; status: ReviewStatus }) =>
        reviewsService.setStatus(reviewId, status),
      onSuccess: invalidate,
    }),
    replyToReview: useMutation({
      mutationFn: ({ reviewId, reply }: { reviewId: EntityId; reply: string }) => reviewsService.reply(reviewId, reply),
      onSuccess: invalidate,
    }),
    bulkSetReviewStatus: useMutation({
      mutationFn: ({ reviewIds, status }: { reviewIds: readonly EntityId[]; status: ReviewStatus }) =>
        reviewsService.bulkSetStatus(reviewIds, status),
      onSuccess: invalidate,
    }),
    deleteReview: useMutation({
      mutationFn: (reviewId: EntityId) => reviewsService.delete(reviewId),
      onSuccess: invalidate,
    }),
    bulkDeleteReviews: useMutation({
      mutationFn: (reviewIds: readonly EntityId[]) => reviewsService.bulkDelete(reviewIds),
      onSuccess: invalidate,
    }),
    exportReviews: useMutation({
      mutationFn: (request: ReviewListRequest) => reviewsService.exportCsv(request),
    }),
  };
}
