"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { useI18n } from "@/i18n/i18n-provider";
import { isPaidOrder } from "@/lib/order-actions";
import { orderStatusUpdateSchema, type OrderStatusUpdateValues } from "@/schemas/order";
import type { Order } from "@/types/domain";

/**
 * Moves an open order along. Cancelling and refunding are separate buttons:
 * they move money and stock, so they ask for confirmation.
 */
export function OrderStatusForm({
  order,
  pending,
  onSubmit,
}: {
  order: Order;
  pending?: boolean;
  onSubmit: (values: OrderStatusUpdateValues) => Promise<void> | void;
}) {
  const { t } = useI18n();
  const form = useForm<OrderStatusUpdateValues>({
    resolver: zodResolver(orderStatusUpdateSchema),
    defaultValues: {
      status: order.status,
      internalNotes: "",
      paymentReceived: false,
    },
  });
  const status = useWatch({ control: form.control, name: "status" });
  const canCollect = status === "delivered" && !order.paymentProvider && !isPaidOrder(order);

  return (
    <form
      className="space-y-3"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({ ...values, paymentReceived: canCollect && values.paymentReceived }),
      )}
    >
      <FormField label="Status" htmlFor="order-status" error={form.formState.errors.status?.message}>
        <Select id="order-status" {...form.register("status")}>
          <option value="pending">Pending</option>
          <option value="processing" disabled={order.awaitingApproval}>
            Processing
          </option>
          <option value="shipped" disabled={order.awaitingApproval}>
            Shipped
          </option>
          <option value="delivered" disabled={order.awaitingApproval}>
            Delivered
          </option>
        </Select>
      </FormField>
      {canCollect ? (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox {...form.register("paymentReceived")} />
          {t("The payment was collected on delivery")}
        </label>
      ) : null}
      <FormField label="Internal notes" htmlFor="internalNotes" error={form.formState.errors.internalNotes?.message}>
        <Textarea id="internalNotes" {...form.register("internalNotes")} />
      </FormField>
      <Button type="submit" disabled={pending}>
        {pending ? "Updating..." : "Update order"}
      </Button>
    </form>
  );
}
