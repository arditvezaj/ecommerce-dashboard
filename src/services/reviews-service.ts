import {
  asBulkActionResult,
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { BulkActionResult, CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { EntityId, Review } from "@/types/domain";

export type ReviewStatus = Review["status"];
export type ReviewSortField = "productName" | "authorName" | "rating" | "status" | "updatedAt";

export type ReviewListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: ReviewSortField; direction: "asc" | "desc" };
  status?: ReviewStatus | "all";
  rating?: number | "all";
};

export type UpsertReviewInput = Omit<Review, "id" | "createdAt" | "updatedAt">;

export const reviewsService = {
  async list(request: ReviewListRequest): Promise<PaginatedResponse<Review>> {
    return requestJson<PaginatedResponse<Review>>({
      path: "/reviews",
      query: buildListQuery(request),
    });
  },

  async create(input: UpsertReviewInput): Promise<Review> {
    return requestJson<Review, UpsertReviewInput>({
      method: "POST",
      path: "/reviews",
      body: input,
    });
  },

  async update(reviewId: EntityId, input: UpsertReviewInput): Promise<Review> {
    return requestJson<Review, UpsertReviewInput>({
      method: "PATCH",
      path: `/reviews/${encodeURIComponent(reviewId)}`,
      body: input,
    });
  },

  async setStatus(reviewId: EntityId, status: ReviewStatus): Promise<Review> {
    return requestJson<Review, { status: ReviewStatus }>({
      method: "PATCH",
      path: `/reviews/${encodeURIComponent(reviewId)}/status`,
      body: { status },
    });
  },

  /** The public answer below the review. */
  async reply(reviewId: EntityId, reply: string): Promise<Review> {
    return requestJson<Review, { reply: string }>({
      method: "POST",
      path: `/reviews/${encodeURIComponent(reviewId)}/reply`,
      body: { reply },
    });
  },

  async bulkSetStatus(reviewIds: readonly EntityId[], status: ReviewStatus): Promise<BulkActionResult> {
    const response = await requestJson<
      BulkActionResult,
      { reviewIds: readonly EntityId[]; status: ReviewStatus }
    >({
      method: "POST",
      path: "/reviews/bulk-status",
      body: { reviewIds, status },
    });

    return asBulkActionResult(response, reviewIds);
  },

  async delete(reviewId: EntityId): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/reviews/${encodeURIComponent(reviewId)}`,
    });

    return asBulkActionResult(response, [reviewId]);
  },

  async bulkDelete(reviewIds: readonly EntityId[]): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult, { reviewIds: readonly EntityId[] }>({
      method: "POST",
      path: "/reviews/bulk-delete",
      body: { reviewIds },
    });

    return asBulkActionResult(response, reviewIds);
  },

  async exportCsv(request: ReviewListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/reviews/export", listQueryBody(request));
  },
};
