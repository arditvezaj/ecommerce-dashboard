"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, X } from "lucide-react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CountrySelect } from "@/components/shared/country-select";
import { FormField } from "@/components/shared/form-field";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { countryName } from "@/lib/countries";
import { shippingZoneFormSchema, type ShippingZoneFormValues } from "@/schemas/platform-settings";
import type { UpsertShippingZoneInput } from "@/services/settings-service";
import type { ShippingMethod, ShippingZone } from "@/types/domain";

const numberOrNull = (value: unknown) =>
  value === "" || value === null || value === undefined ? null : Number(value);

export function ShippingZoneForm({
  zone,
  methods,
  pending,
  onSubmit,
  onCancel,
}: {
  zone?: ShippingZone;
  methods: readonly ShippingMethod[];
  pending: boolean;
  onSubmit: (input: UpsertShippingZoneInput) => void;
  onCancel: () => void;
}) {
  const { locale, t } = useI18n();
  const form = useForm<ShippingZoneFormValues>({
    resolver: zodResolver(shippingZoneFormSchema),
    defaultValues: {
      name: zone?.name ?? "",
      countries: zone?.countries ?? [],
      cities: zone?.cities.join("\n") ?? "",
      active: zone?.active ?? true,
      rates: (zone?.rates ?? []).map((rate) => ({
        shippingMethodId: rate.shippingMethodId,
        price: rate.price,
        minWeightGrams: rate.minWeightGrams,
        maxWeightGrams: rate.maxWeightGrams,
        estimatedDays: rate.estimatedDays ?? "",
      })),
    },
  });
  const rates = useFieldArray({ control: form.control, name: "rates" });
  const countries = useWatch({ control: form.control, name: "countries" });
  const errors = form.formState.errors;
  useUnsavedChanges(form.formState.isDirty && !pending);

  const setCountries = (codes: string[]) =>
    form.setValue("countries", codes, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          name: values.name,
          countries: values.countries,
          cities: values.cities
            .split(/[\n,;]/)
            .map((city) => city.trim())
            .filter(Boolean),
          active: values.active,
          rates: values.rates.map((rate) => ({
            ...rate,
            minWeightGrams: rate.minWeightGrams ?? 0,
            estimatedDays: rate.estimatedDays || null,
          })),
        }),
      )}
    >
      <FormField label="Name" htmlFor="zone-name" error={errors.name?.message}>
        <Input id="zone-name" {...form.register("name")} />
      </FormField>
      <FormField label="Countries" htmlFor="zone-country" error={errors.countries?.message}>
        <div className="space-y-2">
          {countries.length ? (
            <ul className="flex flex-wrap gap-2">
              {countries.map((code) => (
                <li key={code} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs">
                  {countryName(code, locale)}
                  <button
                    type="button"
                    className="cursor-pointer rounded-full p-0.5 hover:text-danger"
                    aria-label={`${t("Remove")}: ${countryName(code, locale)}`}
                    onClick={() => setCountries(countries.filter((item) => item !== code))}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <CountrySelect
            id="zone-country"
            emptyLabel="Add a country"
            exclude={countries}
            value=""
            onChange={(event) => event.target.value && setCountries([...countries, event.target.value])}
          />
        </div>
      </FormField>
      <FormField label="Cities, one per line (empty = the whole country)" htmlFor="zone-cities" error={errors.cities?.message}>
        <Textarea id="zone-cities" rows={3} {...form.register("cities")} />
      </FormField>
      <fieldset className="space-y-3 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-medium">{t("Rates")}</legend>
        <p className="text-xs text-muted-foreground">
          {t("A transport method without any rates costs its own price everywhere. Once it has a rate, it only delivers to zones with a rate for it.")}
        </p>
        {rates.fields.map((field, index) => {
          const rateErrors = errors.rates?.[index];
          const id = (name: string) => `zone-rate-${index}-${name}`;
          return (
            <div key={field.id} className="grid items-start gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Transport method" htmlFor={id("method")} error={rateErrors?.shippingMethodId?.message}>
                <Select id={id("method")} {...form.register(`rates.${index}.shippingMethodId`)}>
                  <option value="">Select a transport method.</option>
                  {methods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Price" htmlFor={id("price")} error={rateErrors?.price?.message}>
                <Input
                  id={id("price")}
                  type="number"
                  min={0}
                  step="0.01"
                  {...form.register(`rates.${index}.price`, { valueAsNumber: true })}
                />
              </FormField>
              <FormField label="Estimated delivery (optional)" htmlFor={id("days")} error={rateErrors?.estimatedDays?.message}>
                <Input id={id("days")} {...form.register(`rates.${index}.estimatedDays`)} />
              </FormField>
              <FormField label="From weight (grams)" htmlFor={id("min")} error={rateErrors?.minWeightGrams?.message}>
                <Input
                  id={id("min")}
                  type="number"
                  min={0}
                  {...form.register(`rates.${index}.minWeightGrams`, { setValueAs: numberOrNull })}
                />
              </FormField>
              <FormField label="Below weight (empty = no limit)" htmlFor={id("max")} error={rateErrors?.maxWeightGrams?.message}>
                <Input
                  id={id("max")}
                  type="number"
                  min={1}
                  {...form.register(`rates.${index}.maxWeightGrams`, { setValueAs: numberOrNull })}
                />
              </FormField>
              <div className="flex justify-end self-end">
                <Button type="button" variant="ghost" className="text-danger" onClick={() => rates.remove(index)}>
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              </div>
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            rates.append({
              shippingMethodId: methods.length === 1 ? methods[0].id : "",
              price: 0,
              minWeightGrams: 0,
              maxWeightGrams: null,
              estimatedDays: "",
            })
          }
        >
          <Plus className="h-4 w-4" />
          Add rate
        </Button>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        {t("Active")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save zone"}
        </Button>
      </div>
    </form>
  );
}
