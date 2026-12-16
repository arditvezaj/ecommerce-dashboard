"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { customerFormSchema, type CustomerFormValues } from "@/schemas/customer";
import type { UpdateCustomerInput } from "@/services/customers-service";
import type { Customer } from "@/types/domain";

export function CustomerForm({
  customer,
  pending,
  onSubmit,
  onCancel,
}: {
  customer: Customer;
  pending?: boolean;
  onSubmit: (input: UpdateCustomerInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: { name: customer.name, phone: customer.phone ?? "" },
  });

  useEffect(() => {
    form.reset({ name: customer.name, phone: customer.phone ?? "" });
  }, [customer, form]);

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) => onSubmit({ name: values.name, phone: values.phone }))}
    >
      <FormField label="Email" htmlFor="customer-email">
        <Input id="customer-email" value={customer.email} disabled readOnly />
      </FormField>
      <FormField label="Name" htmlFor="customer-name" error={form.formState.errors.name?.message}>
        <Input id="customer-name" {...form.register("name")} />
      </FormField>
      <FormField label="Phone" htmlFor="customer-phone" error={form.formState.errors.phone?.message}>
        <Input id="customer-phone" type="tel" {...form.register("phone")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save customer"}
        </Button>
      </div>
    </form>
  );
}
