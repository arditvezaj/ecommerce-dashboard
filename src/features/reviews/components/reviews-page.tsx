"use client";

import { Check, Eye, FileDown, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { ReviewDetailDialog } from "@/features/reviews/components/review-detail-dialog";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { useReviewMutations, useReviews } from "@/features/reviews/hooks/use-reviews";
import { useAllProducts } from "@/features/products/hooks/use-products";
import { useI18n } from "@/i18n/i18n-provider";
import { downloadCsvExport, formatDate, formatNumber } from "@/lib/utils";
import type { ReviewListRequest, ReviewSortField, ReviewStatus } from "@/services/reviews-service";
import { useToastStore } from "@/stores/toast-store";
import type { Review } from "@/types/domain";

const reviewStatuses: Array<ReviewStatus | "all"> = ["all", "pending", "approved", "rejected"];
const ratingOptions: Array<number | "all"> = ["all", 5, 4, 3, 2, 1];

export function ReviewsPage() {
  const [request, setRequest] = useState<ReviewListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    status: "all",
    rating: "all",
    sort: { field: "updatedAt", direction: "desc" },
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingReview, setEditingReview] = useState<Review | undefined>();
  const [viewedReview, setViewedReview] = useState<Review | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const reviewsQuery = useReviews(request);
  const productsQuery = useAllProducts();
  const mutations = useReviewMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();

  const statusPending = mutations.setReviewStatus.isPending || mutations.bulkSetReviewStatus.isPending;

  const setReviewStatus = useCallback((reviewId: string, status: ReviewStatus) => {
    mutations.setReviewStatus.mutate(
      { reviewId, status },
      {
        onSuccess: () =>
          pushToast({
            tone: "success",
            title: status === "approved" ? "Review approved" : "Review updated",
          }),
      },
    );
  }, [mutations.setReviewStatus, pushToast]);

  const columns = useMemo<readonly DataTableColumn<Review, ReviewSortField>[]>(
    () => [
      {
        id: "product",
        header: "Product",
        sortable: "productName",
        cell: (review) => (
          <div>
            <p className="font-medium">{review.productName}</p>
            <p className="text-xs text-muted-foreground">{review.authorName}</p>
          </div>
        ),
      },
      {
        id: "rating",
        header: "Rating",
        sortable: "rating",
        cell: (review) => (
          <span className="inline-flex items-center gap-1 font-semibold text-warning">
            <Star className="h-4 w-4 fill-current" />
            {review.rating}/5
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        sortable: "status",
        cell: (review) => <StatusBadge value={review.status} />,
      },
      {
        id: "comment",
        header: "Comment",
        cell: (review) => <span className="line-clamp-2 text-sm text-muted-foreground">{review.comment}{review.images?.length ? ` (${t("Photos")}: ${review.images.length})` : ""}</span>,
      },
      {
        id: "updated",
        header: "Updated",
        sortable: "updatedAt",
        cell: (review) => formatDate(review.updatedAt),
      },
      {
        id: "actions",
        header: "Actions",
        cell: (review) => (
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setViewedReview(review)}>
              <Eye className="h-4 w-4" />
              View
            </Button>
            <PermissionGate module="reviews" action="approve">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={statusPending || review.status === "approved"}
                onClick={() => setReviewStatus(review.id, "approved")}
              >
                <Check className="h-4 w-4" />
                Approve
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={statusPending || review.status === "rejected"}
                onClick={() => setReviewStatus(review.id, "rejected")}
              >
                <X className="h-4 w-4" />
                Reject
              </Button>
            </PermissionGate>
            <PermissionGate module="reviews" action="update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingReview(review);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="reviews" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => {
                  setSelectedIds([review.id]);
                  setDeleteOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
        className: "text-right",
      },
    ],
    [setReviewStatus, statusPending, t],
  );

  const submitReview = async (input: Parameters<typeof mutations.createReview.mutateAsync>[0]) => {
    if (editingReview) {
      await mutations.updateReview.mutateAsync({ reviewId: editingReview.id, input });
      pushToast({ tone: "success", title: "Review updated" });
    } else {
      await mutations.createReview.mutateAsync(input);
      pushToast({ tone: "success", title: "Review created" });
    }

    setFormOpen(false);
    setEditingReview(undefined);
  };

  const exportReviews = () => {
    mutations.exportReviews.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "reviews.csv");
        pushToast({ tone: "success", title: "Reviews exported" });
      },
    });
  };

  const bulkSetStatus = (status: ReviewStatus) => {
    mutations.bulkSetReviewStatus.mutate(
      { reviewIds: selectedIds, status },
      {
        onSuccess: () => {
          pushToast({ tone: "success", title: "Reviews updated" });
          setSelectedIds([]);
        },
      },
    );
  };

  const confirmDelete = () => {
    mutations.bulkDeleteReviews.mutate(selectedIds, {
      onSuccess: (result) => {
        pushToast({
          tone: "success",
          title: "Reviews deleted",
          description: `${result.affectedIds.length} ${t("review records removed.")}`,
        });
        setSelectedIds([]);
        setDeleteOpen(false);
      },
    });
  };

  const visibleReviews = reviewsQuery.data?.data ?? [];
  const pendingVisible = visibleReviews.filter((review) => review.status === "pending").length;
  const averageRating =
    visibleReviews.length > 0
      ? visibleReviews.reduce((total, review) => total + review.rating, 0) / visibleReviews.length
      : 0;

  return (
    <RouteGuard module="reviews" action="view">
      <PageHeader
        title="Reviews"
        description="Moderate product feedback, resolve pending reviews, and export rating data."
        actions={
          <>
            <PermissionGate module="reviews" action="export">
              <Button type="button" variant="outline" onClick={exportReviews} disabled={mutations.exportReviews.isPending}>
                <FileDown className="h-4 w-4" />
                Export
              </Button>
            </PermissionGate>
            <PermissionGate module="reviews" action="create">
              <Button
                type="button"
                onClick={() => {
                  setEditingReview(undefined);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                New review
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricChip label="Total results" value={formatNumber(reviewsQuery.data?.meta.totalItems ?? 0)} tone="teal" />
          <MetricChip label="Pending visible" value={formatNumber(pendingVisible)} tone="amber" />
          <MetricChip label="Average rating" value={averageRating.toFixed(1)} tone="indigo" />
          <MetricChip label="Selected" value={formatNumber(selectedIds.length)} tone="rose" />
        </div>
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_minmax(180px,auto)_minmax(180px,auto)] md:[&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
          <Input
            placeholder="Search products, authors, comments..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.status}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                status: event.target.value as ReviewListRequest["status"],
                page: 1,
              }))
            }
          >
            {reviewStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
          <Select
            value={String(request.rating)}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                rating: event.target.value === "all" ? "all" : Number(event.target.value),
                page: 1,
              }))
            }
          >
            {ratingOptions.map((rating) => (
              <option key={rating} value={rating}>
                {rating === "all" ? "All ratings" : rating === 1 ? "1 star" : `${rating} stars`}
              </option>
            ))}
          </Select>
        </div>
        {selectedIds.length > 0 ? (
          <div className="surface-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3">
            <span className="text-sm text-muted-foreground">
              {selectedIds.length} {t("selected")}
            </span>
            <div className="flex flex-wrap gap-2">
              <PermissionGate module="reviews" action="approve">
                <Button type="button" variant="outline" size="sm" disabled={statusPending} onClick={() => bulkSetStatus("approved")}>
                  <Check className="h-4 w-4" />
                  Approve
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={statusPending} onClick={() => bulkSetStatus("rejected")}>
                  <X className="h-4 w-4" />
                  Reject
                </Button>
              </PermissionGate>
              <PermissionGate module="reviews" action="delete">
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete selected
                </Button>
              </PermissionGate>
            </div>
          </div>
        ) : null}
        {reviewsQuery.isError ? <ErrorState error={reviewsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={visibleReviews}
            columns={columns}
            getRowId={(review) => review.id}
            isLoading={reviewsQuery.isLoading}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
            emptyTitle="No reviews found"
            emptyDescription="Create a review or adjust your moderation filters."
          />
          {reviewsQuery.data ? (
            <Pagination
              meta={reviewsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog
        open={formOpen}
        title={editingReview ? "Edit review" : "Create review"}
        description="Reviews can be held pending, approved for storefront display, or rejected."
        onClose={() => {
          setFormOpen(false);
          setEditingReview(undefined);
        }}
      >
        <ReviewForm
          review={editingReview}
          products={productsQuery.data ?? []}
          pending={mutations.createReview.isPending || mutations.updateReview.isPending}
          onSubmit={submitReview}
          onCancel={() => {
            setFormOpen(false);
            setEditingReview(undefined);
          }}
        />
      </Dialog>
      {viewedReview ? <ReviewDetailDialog review={viewedReview} onClose={() => setViewedReview(null)} /> : null}
      <ConfirmDialog
        open={deleteOpen}
        title="Delete reviews"
        description="Selected reviews will be removed from moderation history. Production authorization should enforce the same delete permission."
        confirmLabel="Delete"
        destructive
        pending={mutations.bulkDeleteReviews.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </RouteGuard>
  );
}
