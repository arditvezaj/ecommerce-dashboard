"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormField } from "@/components/shared/form-field";
import { useI18n } from "@/i18n/i18n-provider";
import { storeRulesFormSchema, type StoreRulesFormValues } from "@/schemas/settings";
import type { AppSettings } from "@/types/domain";

const toValues = (settings: AppSettings): StoreRulesFormValues => ({
  taxMode: settings.taxMode,
  returnWindowDays: settings.returnWindowDays,
  abandonedCartEnabled: settings.abandonedCartEnabled,
  abandonedCartHours: settings.abandonedCartHours,
  loyaltyEnabled: settings.loyaltyEnabled,
  loyaltyPointsPerUnit: settings.loyaltyPointsPerUnit,
  loyaltyPointValue: settings.loyaltyPointValue,
  referralPoints: settings.referralPoints,
});

/** Tax calculation, returns, cart reminders, loyalty points and referrals. */
export function StoreRulesForm({
  settings,
  pending,
  onSubmit,
}: {
  settings: AppSettings;
  pending: boolean;
  onSubmit: (values: AppSettings) => Promise<void>;
}) {
  const { t } = useI18n();
  const form = useForm<StoreRulesFormValues>({
    resolver: zodResolver(storeRulesFormSchema),
    defaultValues: toValues(settings),
  });
  const errors = form.formState.errors;

  useEffect(() => {
    // Saving the other settings form must not undo what is being typed here.
    form.reset(toValues(settings), { keepDirtyValues: true });
  }, [form, settings]);

  const save = form.handleSubmit(async (values) => {
    await onSubmit({ ...settings, ...values });
    form.reset(values);
  });

  return (
    <form className="space-y-5" onSubmit={save}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Tax calculation" htmlFor="taxMode" error={errors.taxMode?.message}>
          <Select id="taxMode" {...form.register("taxMode")}>
            <option value="PRODUCT">{"Each product's own tax rate"}</option>
            <option value="DESTINATION">Tax rules of the delivery country</option>
          </Select>
        </FormField>
        <FormField
          label="Days to request a return (0 = no returns)"
          htmlFor="returnWindowDays"
          error={errors.returnWindowDays?.message}
        >
          <Input id="returnWindowDays" type="number" min={0} max={365} {...form.register("returnWindowDays", { valueAsNumber: true })} />
        </FormField>
      </div>
      <fieldset className="space-y-3 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-medium">{t("Cart reminders")}</legend>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox {...form.register("abandonedCartEnabled")} />
          {t("Remind customers who agreed to offers about a cart they left")}
        </label>
        <div className="max-w-xs">
          <FormField label="Hours until the reminder" htmlFor="abandonedCartHours" error={errors.abandonedCartHours?.message}>
            <Input id="abandonedCartHours" type="number" min={1} max={720} {...form.register("abandonedCartHours", { valueAsNumber: true })} />
          </FormField>
        </div>
      </fieldset>
      <fieldset className="space-y-3 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-medium">{t("Loyalty and referrals")}</legend>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox {...form.register("loyaltyEnabled")} />
          {t("Customers earn points and pay with them")}
        </label>
        <div className="grid gap-4 md:grid-cols-3">
          <FormField label="Points per currency unit spent" htmlFor="loyaltyPointsPerUnit" error={errors.loyaltyPointsPerUnit?.message}>
            <Input id="loyaltyPointsPerUnit" type="number" min={0} max={1000} {...form.register("loyaltyPointsPerUnit", { valueAsNumber: true })} />
          </FormField>
          <FormField label="Value of one point" htmlFor="loyaltyPointValue" error={errors.loyaltyPointValue?.message}>
            <Input id="loyaltyPointValue" type="number" min={0} step="0.0001" {...form.register("loyaltyPointValue", { valueAsNumber: true })} />
          </FormField>
          <FormField label="Points for a referral, for both sides" htmlFor="referralPoints" error={errors.referralPoints?.message}>
            <Input id="referralPoints" type="number" min={0} {...form.register("referralPoints", { valueAsNumber: true })} />
          </FormField>
        </div>
      </fieldset>
      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" disabled={pending || form.formState.isSubmitting}>
          {pending ? "Saving..." : "Save rules"}
        </Button>
      </div>
    </form>
  );
}
