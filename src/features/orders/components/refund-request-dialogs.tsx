"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { useI18n } from "@/i18n/i18n-provider";
import {
  declineRefundRequestSchema,
  refundRequestSchema,
  type DeclineRefundRequestValues,
  type RefundRequestValues,
} from "@/schemas/order";

/** Staff without refund rights: ask a manager to refund (reason required). */
export function RequestRefundDialog({
  open,
  orderNumber,
  pending,
  onSubmit,
  onClose,
}: {
  open: boolean;
  orderNumber: string;
  pending: boolean;
  onSubmit: (values: RefundRequestValues) => Promise<boolean>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const form = useForm<RefundRequestValues>({
    resolver: zodResolver(refundRequestSchema),
    defaultValues: { reason: "" },
  });
  const close = () => {
    form.reset();
    onClose();
  };

  return (
    <Dialog
      open={open}
      title="Request refund"
      description="A manager reviews the request and refunds the order or declines it."
      onClose={close}
      className="max-w-md"
    >
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          // Keep what was typed when the API refused it (its message is shown as a toast).
          if (await onSubmit(values)) {
            form.reset();
          }
        })}
      >
        <p className="text-sm text-muted-foreground">
          {t("Order number")}: <span className="font-medium text-foreground">{orderNumber}</span>
        </p>
        <FormField label="Reason" htmlFor="refund-request-reason" error={form.formState.errors.reason?.message}>
          <Textarea
            id="refund-request-reason"
            placeholder="Why should this order be refunded?"
            {...form.register("reason")}
          />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending..." : "Send request"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Managers: close the request without refunding, with an optional note for the timeline. */
export function DeclineRefundRequestDialog({
  open,
  pending,
  onSubmit,
  onClose,
}: {
  open: boolean;
  pending: boolean;
  onSubmit: (values: DeclineRefundRequestValues) => Promise<boolean>;
  onClose: () => void;
}) {
  const form = useForm<DeclineRefundRequestValues>({
    resolver: zodResolver(declineRefundRequestSchema),
    defaultValues: { note: "" },
  });
  const close = () => {
    form.reset();
    onClose();
  };

  return (
    <Dialog
      open={open}
      title="Decline refund request"
      description="The order is not refunded. The request is closed and your note is added to the order timeline."
      onClose={close}
      className="max-w-md"
    >
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          // Keep what was typed when the API refused it (its message is shown as a toast).
          if (await onSubmit(values)) {
            form.reset();
          }
        })}
      >
        <FormField label="Note (optional)" htmlFor="refund-decline-note" error={form.formState.errors.note?.message}>
          <Textarea id="refund-decline-note" placeholder="Why is the refund declined?" {...form.register("note")} />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" disabled={pending}>
            {pending ? "Working..." : "Decline request"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
