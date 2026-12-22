"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PhotoList } from "@/components/shared/photo-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { useReviewMutations } from "@/features/reviews/hooks/use-reviews";
import { useI18n } from "@/i18n/i18n-provider";
import { formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { Review } from "@/types/domain";

/** The whole review with its photos, and the store's public answer. */
export function ReviewDetailDialog({ review, onClose }: { review: Review; onClose: () => void }) {
  const { t } = useI18n();
  const { replyToReview } = useReviewMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [reply, setReply] = useState(review.reply ?? "");
  const text = reply.trim();

  return (
    <Dialog open title={review.productName} description={review.authorName} onClose={onClose} className="max-w-xl">
      <div className="space-y-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1 font-semibold text-warning">
            <Star className="h-4 w-4 fill-current" />
            {review.rating}/5
          </span>
          <StatusBadge value={review.status} />
        </div>
        <p className="whitespace-pre-line">{review.comment}</p>
        {review.images?.length ? <PhotoList photos={review.images} /> : null}
        {review.reply ? (
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="font-medium">{t("Reply from the store")}</p>
            <p className="mt-1 whitespace-pre-line">{review.reply}</p>
            {review.repliedAt ? (
              <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(review.repliedAt)}</p>
            ) : null}
          </div>
        ) : null}
        <PermissionGate module="reviews" action="update">
          <form
            className="space-y-3 border-t border-border pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              replyToReview.mutate(
                { reviewId: review.id, reply: text },
                {
                  onSuccess: () => {
                    pushToast({ tone: "success", title: "Reply published" });
                    onClose();
                  },
                },
              );
            }}
          >
            <FormField label={review.reply ? "Change the reply" : "Public reply"} htmlFor="review-reply">
              <Textarea
                id="review-reply"
                maxLength={2000}
                rows={4}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
              />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" disabled={!text || text === review.reply || replyToReview.isPending}>
                {replyToReview.isPending ? "Saving..." : "Publish reply"}
              </Button>
            </div>
          </form>
        </PermissionGate>
      </div>
    </Dialog>
  );
}
