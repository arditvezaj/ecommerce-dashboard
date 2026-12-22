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
import { ImageUploader } from "@/components/shared/image-uploader";
import { useI18n } from "@/i18n/i18n-provider";
import { settingsFormSchema, type SettingsFormValues } from "@/schemas/settings";
import type { AppSettings, Warehouse } from "@/types/domain";

export function SettingsForm({
  settings,
  warehouses,
  pending,
  onSubmit,
}: {
  settings: AppSettings;
  warehouses: readonly Warehouse[];
  pending?: boolean;
  onSubmit: (values: AppSettings) => Promise<void> | void;
}) {
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: settings,
  });
  const storeLogoUrl = useWatch({ control: form.control, name: "storeLogoUrl" });

  useEffect(() => {
    form.reset(settings, { keepDirtyValues: true });
  }, [form, settings]);

  // The select cannot show the saved warehouse until its option exists, so
  // apply the value again once the warehouses have loaded.
  useEffect(() => {
    if (warehouses.length > 0) {
      form.setValue("defaultWarehouseId", form.getValues("defaultWarehouseId"));
    }
  }, [form, warehouses]);
  const { t } = useI18n();

  const save = form.handleSubmit(async (values) => {
    await onSubmit({ ...settings, ...values });
    form.reset(values);
  });

  return (
    <form className="space-y-4" onSubmit={save}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Store name" htmlFor="storeName" error={form.formState.errors.storeName?.message}>
          <Input id="storeName" {...form.register("storeName")} />
        </FormField>
        <FormField label="Storefront URL" htmlFor="storefrontUrl" error={form.formState.errors.storefrontUrl?.message}>
          <Input id="storefrontUrl" {...form.register("storefrontUrl")} />
        </FormField>
        <FormField label="Support email" htmlFor="supportEmail" error={form.formState.errors.supportEmail?.message}>
          <Input id="supportEmail" type="email" {...form.register("supportEmail")} />
        </FormField>
        <FormField label="Currency" htmlFor="defaultCurrency" error={form.formState.errors.defaultCurrency?.message}>
          <Select id="defaultCurrency" {...form.register("defaultCurrency")}>
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
            <option value="HUF">HUF</option>
          </Select>
        </FormField>
        <FormField label="Default warehouse" htmlFor="defaultWarehouseId" error={form.formState.errors.defaultWarehouseId?.message}>
          <Select id="defaultWarehouseId" {...form.register("defaultWarehouseId")}>
            <option value="">Select a warehouse.</option>
            {warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Order approval threshold"
          htmlFor="orderApprovalThreshold"
          error={form.formState.errors.orderApprovalThreshold?.message}
        >
          <Input id="orderApprovalThreshold" type="number" {...form.register("orderApprovalThreshold", { valueAsNumber: true })} />
        </FormField>
      </div>
      <FormField
        label="Store description"
        htmlFor="storeDescription"
        error={form.formState.errors.storeDescription?.message}
      >
        <Textarea id="storeDescription" {...form.register("storeDescription")} />
      </FormField>
      <FormField label="Store logo" htmlFor="storeLogoUrl" error={form.formState.errors.storeLogoUrl?.message}>
        <ImageUploader
          label="Store logo"
          value={storeLogoUrl ? [storeLogoUrl] : []}
          onChange={(images) =>
            form.setValue("storeLogoUrl", images[0] ?? "", {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("lowStockDigestEnabled")} />
        {t("Send low-stock digest")}
      </label>
      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" disabled={pending || form.formState.isSubmitting}>
          {pending ? "Saving..." : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
