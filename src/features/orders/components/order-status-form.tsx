"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { orderStatusUpdateSchema, type OrderStatusUpdateValues } from "@/schemas/order";
import type { OrderStatus } from "@/types/domain";

export function OrderStatusForm({
  defaultStatus,
  pending,
  onSubmit,
}: {
  defaultStatus: OrderStatus;
  pending?: boolean;
  onSubmit: (values: OrderStatusUpdateValues) => Promise<void> | void;
}) {
  const form = useForm<OrderStatusUpdateValues>({
    resolver: zodResolver(orderStatusUpdateSchema),
    defaultValues: {
      status: defaultStatus,
      internalNotes: "",
    },
  });

  return (
    <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
      <FormField label="Status" htmlFor="order-status" error={form.formState.errors.status?.message}>
        <Select id="order-status" {...form.register("status")}>
          <option value="pending">Pending</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </Select>
      </FormField>
      <FormField label="Internal notes" htmlFor="internalNotes" error={form.formState.errors.internalNotes?.message}>
        <Textarea id="internalNotes" {...form.register("internalNotes")} />
      </FormField>
      <Button type="submit" disabled={pending}>
        {pending ? "Updating..." : "Update order"}
      </Button>
    </form>
  );
}
