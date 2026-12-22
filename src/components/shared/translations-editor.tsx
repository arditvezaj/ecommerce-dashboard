"use client";

import { Languages } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { localeOptions } from "@/i18n/translations";
import { useI18n } from "@/i18n/i18n-provider";
import type { Translations } from "@/types/domain";

export type TranslationFieldConfig<TField extends string> = {
  name: TField;
  label: string;
  multiline?: boolean;
  rows?: number;
};

/** Empty texts are dropped; null when nothing is left, which clears them all in the API. */
export function cleanTranslations<TField extends string>(
  translations: Translations<TField>,
): Translations<TField> | null {
  const languages = Object.entries(translations).flatMap(([locale, texts]) => {
    const filled = Object.entries(texts ?? {}).filter(
      ([, text]) => typeof text === "string" && text.trim() !== "",
    );
    return filled.length ? [[locale, Object.fromEntries(filled)] as const] : [];
  });
  return languages.length ? (Object.fromEntries(languages) as Translations<TField>) : null;
}

/** Texts per shop language; empty ones fall back to the main text. */
export function TranslationsEditor<TField extends string>({
  value,
  onChange,
  fields,
  idPrefix,
  disabled,
}: {
  value: Translations<TField>;
  onChange: (value: Translations<TField>) => void;
  fields: ReadonlyArray<TranslationFieldConfig<TField>>;
  idPrefix: string;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const [language, setLanguage] = useState<string>(localeOptions[0].value);
  const texts: Partial<Record<TField, string>> = value[language] ?? {};
  const isTranslated = (locale: string) =>
    Object.values(value[locale] ?? {}).some((text) => typeof text === "string" && text.trim() !== "");

  return (
    <fieldset className="space-y-4 rounded-xl border border-border p-4">
      <legend className="flex items-center gap-2 px-1 text-sm font-medium">
        <Languages className="h-4 w-4" />
        {t("Translations")}
      </legend>
      <p className="text-xs text-muted-foreground">
        {t("Customers see the main text where a translation is empty.")}
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("Language")}>
        {localeOptions.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={language === option.value ? "default" : "outline"}
            aria-pressed={language === option.value}
            onClick={() => setLanguage(option.value)}
          >
            {`${option.nativeLabel}${isTranslated(option.value) ? " ✓" : ""}`}
          </Button>
        ))}
      </div>
      {fields.map((field) => {
        const id = `${idPrefix}-${language}-${field.name}`;
        const props = {
          id,
          lang: language,
          value: texts[field.name] ?? "",
          disabled,
          onChange: (event: { target: { value: string } }) =>
            onChange({ ...value, [language]: { ...texts, [field.name]: event.target.value } }),
        };
        return (
          <FormField key={id} label={field.label} htmlFor={id}>
            {field.multiline ? <Textarea {...props} rows={field.rows} /> : <Input {...props} />}
          </FormField>
        );
      })}
    </fieldset>
  );
}
