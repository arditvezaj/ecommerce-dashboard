"use client";

import { useMemo } from "react";
import { Select, type SelectProps } from "@/components/ui/select";
import { useI18n } from "@/i18n/i18n-provider";
import { COUNTRY_CODES, countryName } from "@/lib/countries";

/** Countries by name; the value is the ISO code. Text saved before stays selectable. */
export function CountrySelect({
  current,
  emptyLabel = "Select a country",
  exclude,
  ...props
}: Omit<SelectProps, "children"> & {
  current?: string;
  emptyLabel?: string;
  exclude?: readonly string[];
}) {
  const { locale } = useI18n();
  const options = useMemo(() => {
    const codes = current && !COUNTRY_CODES.includes(current) ? [current, ...COUNTRY_CODES] : COUNTRY_CODES;
    return codes
      .filter((code) => !exclude?.includes(code))
      .map((code) => ({ code, name: countryName(code, locale) }))
      .sort((first, second) => first.name.localeCompare(second.name, locale));
  }, [current, exclude, locale]);

  return (
    <Select {...props}>
      <option value="">{emptyLabel}</option>
      {options.map((option) => (
        <option key={option.code} value={option.code}>
          {option.name}
        </option>
      ))}
    </Select>
  );
}
