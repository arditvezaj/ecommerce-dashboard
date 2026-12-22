"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { DealScopeFields } from "@/features/deals/components/deal-scope-fields";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { dealFormSchema, type DealFormValues } from "@/schemas/deal";
import type { UpsertDealInput } from "@/services/deals-service";
import type { Coupon } from "@/types/domain";

const isoToDateInput = (value?: string | null) => value?.slice(0, 10) ?? "";

const dateInputToIso = (value?: string) => (value ? `${value}T00:00:00.000Z` : null);

const dealToFormValues = (deal?: Coupon): DealFormValues => ({
  name: deal?.name ?? "",
  code: deal?.code ?? "",
  description: deal?.description ?? "",
  type: deal?.type ?? "percentage",
  value: deal?.value ?? 10,
  active: deal?.active ?? true,
  usageLimit: deal?.usageLimit ?? undefined,
  minimumOrderValue: deal?.minimumOrderValue ?? undefined,
  perCustomerLimit: deal?.perCustomerLimit ?? undefined,
  firstOrderOnly: deal?.firstOrderOnly ?? false,
  productIds: deal?.productIds ?? [],
  categoryIds: deal?.categoryIds ?? [],
  startsAt: isoToDateInput(deal?.startsAt),
  endsAt: isoToDateInput(deal?.endsAt),
});

const valuesToDealInput = (values: DealFormValues): UpsertDealInput => ({
  name: values.name,
  code: values.code,
  description: values.description,
  type: values.type,
  value: values.type === "free_shipping" ? 0 : values.value,
  active: values.active,
  // Null clears a limit that was emptied.
  usageLimit: values.usageLimit ?? null,
  minimumOrderValue: values.minimumOrderValue ?? null,
  perCustomerLimit: values.perCustomerLimit ?? null,
  firstOrderOnly: values.firstOrderOnly,
  productIds: values.productIds,
  categoryIds: values.categoryIds,
  startsAt: dateInputToIso(values.startsAt),
  endsAt: dateInputToIso(values.endsAt),
});

export function DealForm({
  deal,
  pending,
  onSubmit,
  onCancel,
}: {
  deal?: Coupon;
  pending?: boolean;
  onSubmit: (input: UpsertDealInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<DealFormValues>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: dealToFormValues(deal),
  });
  const type = useWatch({ control: form.control, name: "type" });
  const productIds = useWatch({ control: form.control, name: "productIds" });
  const categoryIds = useWatch({ control: form.control, name: "categoryIds" });
  const { t } = useI18n();

  useUnsavedChanges(form.formState.isDirty && !form.formState.isSubmitting);

  useEffect(() => {
    form.reset(dealToFormValues(deal));
  }, [deal, form]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(valuesToDealInput(values));
    form.reset(values);
  });

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Deal name" htmlFor="name" error={form.formState.errors.name?.message}>
          <Input id="name" {...form.register("name")} />
        </FormField>
        <FormField label="Code" htmlFor="code" error={form.formState.errors.code?.message}>
          <Input id="code" className="uppercase" {...form.register("code")} />
        </FormField>
        <FormField label="Discount type" htmlFor="type" error={form.formState.errors.type?.message}>
          <Select id="type" {...form.register("type")}>
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed amount</option>
            <option value="free_shipping">Free delivery</option>
          </Select>
        </FormField>
        {type === "free_shipping" ? null : (
          <FormField label="Discount value" htmlFor="value" error={form.formState.errors.value?.message}>
            <Input id="value" type="number" step="0.01" {...form.register("value", { valueAsNumber: true })} />
          </FormField>
        )}
        <FormField label="Minimum order" htmlFor="minimumOrderValue" error={form.formState.errors.minimumOrderValue?.message}>
          <Input
            id="minimumOrderValue"
            type="number"
            step="0.01"
            {...form.register("minimumOrderValue", {
              setValueAs: (value) => (value === "" ? undefined : Number(value)),
            })}
          />
        </FormField>
        <FormField label="Usage limit" htmlFor="usageLimit" error={form.formState.errors.usageLimit?.message}>
          <Input
            id="usageLimit"
            type="number"
            {...form.register("usageLimit", {
              setValueAs: (value) => (value === "" ? undefined : Number(value)),
            })}
          />
        </FormField>
        <FormField
          label="Uses per customer"
          htmlFor="perCustomerLimit"
          error={form.formState.errors.perCustomerLimit?.message}
        >
          <Input
            id="perCustomerLimit"
            type="number"
            min={1}
            {...form.register("perCustomerLimit", {
              setValueAs: (value) => (value === "" || value === undefined ? undefined : Number(value)),
            })}
          />
        </FormField>
        <FormField label="Starts" htmlFor="startsAt" error={form.formState.errors.startsAt?.message}>
          <Input id="startsAt" type="date" {...form.register("startsAt")} />
        </FormField>
        <FormField label="Ends" htmlFor="endsAt" error={form.formState.errors.endsAt?.message}>
          <Input id="endsAt" type="date" {...form.register("endsAt")} />
        </FormField>
      </div>
      <FormField label="Description" htmlFor="description" error={form.formState.errors.description?.message}>
        <Textarea id="description" {...form.register("description")} />
      </FormField>
      <DealScopeFields
        productIds={productIds}
        categoryIds={categoryIds}
        onProductsChange={(ids) => form.setValue("productIds", ids, { shouldDirty: true })}
        onCategoriesChange={(ids) => form.setValue("categoryIds", ids, { shouldDirty: true })}
      />
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("firstOrderOnly")} />
        {t("First order only")}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        {t("Active deal")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || form.formState.isSubmitting}>
          {pending || form.formState.isSubmitting ? "Saving..." : deal ? "Save deal" : "Create deal"}
        </Button>
      </div>
    </form>
  );
}
