"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { DataTableColumn } from "@/components/shared/data-table";
import { FormField } from "@/components/shared/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { useSupplierMutations, useSuppliers } from "@/features/inventory/hooks/use-stock-operations";
import { PlatformListPage } from "@/features/settings/components/platform-list-page";
import { useI18n } from "@/i18n/i18n-provider";
import { supplierFormSchema, type SupplierFormValues } from "@/schemas/inventory";
import type { SupplierListRequest, SupplierSortField, UpsertSupplierInput } from "@/services/stock-service";
import type { Supplier } from "@/types/domain";

function SupplierForm({
  supplier,
  pending,
  onSubmit,
  onCancel,
}: {
  supplier?: Supplier;
  pending: boolean;
  onSubmit: (input: UpsertSupplierInput) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: supplier?.name ?? "",
      contactName: supplier?.contactName ?? "",
      email: supplier?.email ?? "",
      phone: supplier?.phone ?? "",
      address: supplier?.address ?? "",
      taxNumber: supplier?.taxNumber ?? "",
      notes: supplier?.notes ?? "",
      active: supplier?.active ?? true,
    },
  });
  const errors = form.formState.errors;

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          name: values.name,
          // Null clears a field that was emptied.
          contactName: values.contactName || null,
          email: values.email || null,
          phone: values.phone || null,
          address: values.address || null,
          taxNumber: values.taxNumber || null,
          notes: values.notes || null,
          active: values.active,
        }),
      )}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Name" htmlFor="supplier-name" error={errors.name?.message}>
          <Input id="supplier-name" {...form.register("name")} />
        </FormField>
        <FormField label="Contact person" htmlFor="supplier-contact" error={errors.contactName?.message}>
          <Input id="supplier-contact" {...form.register("contactName")} />
        </FormField>
        <FormField label="Email" htmlFor="supplier-email" error={errors.email?.message}>
          <Input id="supplier-email" type="email" {...form.register("email")} />
        </FormField>
        <FormField label="Phone" htmlFor="supplier-phone" error={errors.phone?.message}>
          <Input id="supplier-phone" type="tel" {...form.register("phone")} />
        </FormField>
        <FormField label="Address" htmlFor="supplier-address" error={errors.address?.message}>
          <Input id="supplier-address" {...form.register("address")} />
        </FormField>
        <FormField label="Tax number" htmlFor="supplier-tax" error={errors.taxNumber?.message}>
          <Input id="supplier-tax" {...form.register("taxNumber")} />
        </FormField>
      </div>
      <FormField label="Notes" htmlFor="supplier-notes" error={errors.notes?.message}>
        <Textarea id="supplier-notes" {...form.register("notes")} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        {t("Active")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save supplier"}
        </Button>
      </div>
    </form>
  );
}

export function SuppliersPage() {
  const [request, setRequest] = useState<SupplierListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    active: "all",
    sort: { field: "name", direction: "asc" },
  });
  const suppliersQuery = useSuppliers(request);
  const mutations = useSupplierMutations();
  const columns = useMemo<readonly DataTableColumn<Supplier, SupplierSortField>[]>(
    () => [
      {
        id: "name",
        header: "Supplier",
        sortable: "name",
        cell: (supplier) => (
          <div>
            <p className="font-medium">{supplier.name}</p>
            <p className="text-xs text-muted-foreground">{supplier.contactName}</p>
          </div>
        ),
      },
      {
        id: "contact",
        header: "Contact",
        cell: (supplier) => (
          <div>
            <p>{supplier.email}</p>
            <p className="text-xs text-muted-foreground">{supplier.phone}</p>
          </div>
        ),
      },
      { id: "orders", header: "Purchase orders", cell: (supplier) => supplier._count?.purchaseOrders ?? 0 },
      {
        id: "active",
        header: "Status",
        cell: (supplier) => <StatusBadge value={supplier.active ? "active" : "inactive"} />,
      },
    ],
    [],
  );

  return (
    <PlatformListPage<Supplier, UpsertSupplierInput, SupplierSortField>
      module="inventory"
      labels={{
        title: "Suppliers",
        description: "Who the store buys its products from.",
        searchPlaceholder: "Search suppliers...",
        create: "New supplier",
        createTitle: "New supplier",
        editTitle: "Edit supplier",
        dialogDescription: "Contact and billing details of the supplier.",
        created: "Supplier created",
        updated: "Supplier updated",
      }}
      back={{ href: "/inventory", label: "Back to inventory", module: "inventory" }}
      deleteDescription="Delete the supplier {name}? Suppliers with purchase orders can only be set to inactive."
      columns={columns}
      request={request}
      onRequestChange={setRequest}
      query={suppliersQuery}
      onCreate={(input) => mutations.create.mutateAsync(input)}
      onUpdate={(id, input) => mutations.update.mutateAsync({ id, input })}
      onDelete={(id) => mutations.remove.mutateAsync(id)}
      deleting={mutations.remove.isPending}
      renderForm={({ item, onSubmit, onCancel }) => (
        <SupplierForm
          key={item?.id ?? "new"}
          supplier={item}
          pending={mutations.create.isPending || mutations.update.isPending}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      )}
    />
  );
}
