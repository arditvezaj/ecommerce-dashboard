"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { CountrySelect } from "@/components/shared/country-select";
import { FormField } from "@/components/shared/form-field";
import { TaxClassInput } from "@/components/shared/tax-class-input";
import {
  paymentMethodFormSchema,
  shippingMethodFormSchema,
  taxRuleFormSchema,
  type PaymentMethodFormValues,
  type ShippingMethodFormValues,
  type TaxRuleFormValues,
} from "@/schemas/platform-settings";
import type {
  UpsertPaymentMethodInput,
  UpsertShippingMethodInput,
  UpsertTaxRuleInput,
} from "@/services/settings-service";
import type { PaymentMethod, ShippingMethod, TaxRule } from "@/types/domain";
import { useI18n } from "@/i18n/i18n-provider";

function ActiveLabel() {
  const { t } = useI18n();
  return <>{t("Active")}</>;
}

const taxRuleToValues = (taxRule?: TaxRule): TaxRuleFormValues => ({
  name: taxRule?.name ?? "",
  region: taxRule?.region ?? "",
  country: taxRule?.country ?? "",
  taxClass: taxRule?.taxClass ?? "standard",
  rate: taxRule?.rate ?? 8,
  active: taxRule?.active ?? true,
});

const shippingMethodToValues = (method?: ShippingMethod): ShippingMethodFormValues => ({
  name: method?.name ?? "",
  price: method?.price ?? 0,
  active: method?.active ?? true,
  estimatedDays: method?.estimatedDays ?? "",
});

const paymentMethodToValues = (method?: PaymentMethod): PaymentMethodFormValues => ({
  name: method?.name ?? "",
  provider: method?.provider ?? "",
  active: method?.active ?? true,
});

function FormActions({
  pending,
  editing,
  onCancel,
}: {
  pending?: boolean;
  editing: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-border pt-4">
      <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
        Cancel
      </Button>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : editing ? "Save" : "Create"}
      </Button>
    </div>
  );
}

export function TaxRuleForm({
  taxRule,
  pending,
  onSubmit,
  onCancel,
}: {
  taxRule?: TaxRule;
  pending?: boolean;
  onSubmit: (input: UpsertTaxRuleInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<TaxRuleFormValues>({
    resolver: zodResolver(taxRuleFormSchema),
    defaultValues: taxRuleToValues(taxRule),
  });

  useEffect(() => {
    form.reset(taxRuleToValues(taxRule));
  }, [form, taxRule]);

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit((values) => onSubmit({ ...values, country: values.country || null }))}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Name" htmlFor="taxName" error={form.formState.errors.name?.message}>
          <Input id="taxName" {...form.register("name")} />
        </FormField>
        <FormField label="Country" htmlFor="taxCountry" error={form.formState.errors.country?.message}>
          <CountrySelect
            id="taxCountry"
            current={taxRule?.country ?? undefined}
            emptyLabel="No country"
            {...form.register("country")}
          />
        </FormField>
        <FormField label="Tax class" htmlFor="taxRuleClass" error={form.formState.errors.taxClass?.message}>
          <TaxClassInput id="taxRuleClass" {...form.register("taxClass")} />
        </FormField>
        <FormField label="Region" htmlFor="taxRegion" error={form.formState.errors.region?.message}>
          <Input id="taxRegion" {...form.register("region")} />
        </FormField>
        <FormField label="Rate (%)" htmlFor="taxRateValue" error={form.formState.errors.rate?.message}>
          <Input id="taxRateValue" type="number" step="0.01" {...form.register("rate", { valueAsNumber: true })} />
        </FormField>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        <ActiveLabel />
      </label>
      <FormActions pending={pending || form.formState.isSubmitting} editing={Boolean(taxRule)} onCancel={onCancel} />
    </form>
  );
}

export function ShippingMethodForm({
  method,
  pending,
  onSubmit,
  onCancel,
}: {
  method?: ShippingMethod;
  pending?: boolean;
  onSubmit: (input: UpsertShippingMethodInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<ShippingMethodFormValues>({
    resolver: zodResolver(shippingMethodFormSchema),
    defaultValues: shippingMethodToValues(method),
  });

  useEffect(() => {
    form.reset(shippingMethodToValues(method));
  }, [form, method]);

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Name" htmlFor="shippingName" error={form.formState.errors.name?.message}>
          <Input id="shippingName" {...form.register("name")} />
        </FormField>
        <FormField label="Price" htmlFor="shippingPrice" error={form.formState.errors.price?.message}>
          <Input id="shippingPrice" type="number" step="0.01" {...form.register("price", { valueAsNumber: true })} />
        </FormField>
      </div>
      <FormField label="Estimated delivery" htmlFor="estimatedDays" error={form.formState.errors.estimatedDays?.message}>
        <Input id="estimatedDays" {...form.register("estimatedDays")} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        <ActiveLabel />
      </label>
      <FormActions pending={pending || form.formState.isSubmitting} editing={Boolean(method)} onCancel={onCancel} />
    </form>
  );
}

export function PaymentMethodForm({
  method,
  pending,
  onSubmit,
  onCancel,
}: {
  method?: PaymentMethod;
  pending?: boolean;
  onSubmit: (input: UpsertPaymentMethodInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<PaymentMethodFormValues>({
    resolver: zodResolver(paymentMethodFormSchema),
    defaultValues: paymentMethodToValues(method),
  });

  useEffect(() => {
    form.reset(paymentMethodToValues(method));
  }, [form, method]);

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Name" htmlFor="paymentName" error={form.formState.errors.name?.message}>
          <Input id="paymentName" {...form.register("name")} />
        </FormField>
        <FormField label="Provider" htmlFor="paymentProvider" error={form.formState.errors.provider?.message}>
          <Input id="paymentProvider" {...form.register("provider")} />
        </FormField>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        <ActiveLabel />
      </label>
      <FormActions pending={pending || form.formState.isSubmitting} editing={Boolean(method)} onCancel={onCancel} />
    </form>
  );
}
