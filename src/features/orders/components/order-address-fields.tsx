"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { CountrySelect } from "@/components/shared/country-select";
import { FormField } from "@/components/shared/form-field";
import type { OrderAddressValues } from "@/schemas/order";
import type { OrderAddressInput } from "@/services/orders-service";
import type { CustomerAddress, ShippingAddress } from "@/types/domain";

export const addressToValues = (address?: ShippingAddress | CustomerAddress): OrderAddressValues => ({
  name: address?.name ?? "",
  phone: address?.phone ?? "",
  line1: address?.line1 ?? "",
  line2: address?.line2 ?? "",
  city: address?.city ?? "",
  region: address?.region ?? "",
  postalCode: address?.postalCode ?? "",
  country: address?.country ?? "",
});

export const valuesToAddress = (values: OrderAddressValues): OrderAddressInput => ({
  name: values.name,
  phone: values.phone || undefined,
  line1: values.line1,
  line2: values.line2 || undefined,
  city: values.city,
  region: values.region || undefined,
  postalCode: values.postalCode || undefined,
  country: values.country,
});

/** Delivery address inputs under `shippingAddress` of a form. */
export function OrderAddressFields({
  register,
  errors,
  currentCountry,
}: {
  register: UseFormRegister<{ shippingAddress: OrderAddressValues }>;
  errors?: FieldErrors<OrderAddressValues>;
  currentCountry?: string;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField label="Recipient" htmlFor="address-name" error={errors?.name?.message}>
        <Input id="address-name" {...register("shippingAddress.name")} />
      </FormField>
      <FormField label="Phone" htmlFor="address-phone" error={errors?.phone?.message}>
        <Input id="address-phone" type="tel" {...register("shippingAddress.phone")} />
      </FormField>
      <FormField label="Address" htmlFor="address-line1" error={errors?.line1?.message}>
        <Input id="address-line1" {...register("shippingAddress.line1")} />
      </FormField>
      <FormField label="Address line 2" htmlFor="address-line2" error={errors?.line2?.message}>
        <Input id="address-line2" {...register("shippingAddress.line2")} />
      </FormField>
      <FormField label="City" htmlFor="address-city" error={errors?.city?.message}>
        <Input id="address-city" {...register("shippingAddress.city")} />
      </FormField>
      <FormField label="Region" htmlFor="address-region" error={errors?.region?.message}>
        <Input id="address-region" {...register("shippingAddress.region")} />
      </FormField>
      <FormField label="Postal code" htmlFor="address-postalCode" error={errors?.postalCode?.message}>
        <Input id="address-postalCode" {...register("shippingAddress.postalCode")} />
      </FormField>
      <FormField label="Country" htmlFor="address-country" error={errors?.country?.message}>
        <CountrySelect id="address-country" current={currentCountry} {...register("shippingAddress.country")} />
      </FormField>
    </div>
  );
}
