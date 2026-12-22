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
import { cleanTranslations, TranslationsEditor } from "@/components/shared/translations-editor";
import { useI18n } from "@/i18n/i18n-provider";
import { slugify } from "@/lib/utils";
import { brandFormSchema, categoryFormSchema, type BrandFormValues, type CategoryFormValues } from "@/schemas/category";
import type { UpsertBrandInput, UpsertCategoryInput } from "@/services/catalog-service";
import type { Brand, Category } from "@/types/domain";

const categoryTranslationFields = [
  { name: "name", label: "Name" },
  { name: "description", label: "Description", multiline: true },
] as const;

export function CategoryForm({
  category,
  categories,
  pending,
  onSubmit,
  onCancel,
}: {
  category?: Category;
  categories: readonly Category[];
  pending?: boolean;
  onSubmit: (input: UpsertCategoryInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      parentId: category?.parentId ?? "",
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      imageUrl: category?.imageUrl ?? "",
      active: category?.active ?? true,
      displayOrder: category?.displayOrder ?? 0,
      translations: category?.translations ?? {},
    },
  });
  const imageUrl = useWatch({ control: form.control, name: "imageUrl" });
  const translations = useWatch({ control: form.control, name: "translations" });
  const { t } = useI18n();

  useEffect(() => {
    form.reset({
      parentId: category?.parentId ?? "",
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      description: category?.description ?? "",
      imageUrl: category?.imageUrl ?? "",
      active: category?.active ?? true,
      displayOrder: category?.displayOrder ?? 0,
      translations: category?.translations ?? {},
    });
  }, [category, form]);

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          ...values,
          parentId: values.parentId || undefined,
          imageUrl: values.imageUrl || undefined,
          translations: cleanTranslations(values.translations),
        }),
      )}
    >
      <FormField label="Name" htmlFor="category-name" error={form.formState.errors.name?.message}>
        <Input id="category-name" {...form.register("name")} />
      </FormField>
      <FormField label="Slug" htmlFor="category-slug" error={form.formState.errors.slug?.message}>
        <div className="flex gap-2">
          <Input id="category-slug" {...form.register("slug")} />
          <Button
            type="button"
            variant="outline"
            onClick={() => form.setValue("slug", slugify(form.getValues("name")), { shouldValidate: true })}
          >
            Slug
          </Button>
        </div>
      </FormField>
      <FormField label="Parent category" htmlFor="parentId" error={form.formState.errors.parentId?.message}>
        <Select id="parentId" {...form.register("parentId")}>
          <option value="">Top-level category</option>
          {categories
            .filter((item) => item.id !== category?.id)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </Select>
      </FormField>
      <FormField label="Description" htmlFor="category-description" error={form.formState.errors.description?.message}>
        <Textarea id="category-description" {...form.register("description")} />
      </FormField>
      <FormField label="Category image" htmlFor="category-image" error={form.formState.errors.imageUrl?.message}>
        <ImageUploader
          label="Category image"
          value={imageUrl ? [imageUrl] : []}
          onChange={(images) =>
            form.setValue("imageUrl", images[0] ?? "", {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
      </FormField>
      <FormField label="Display order" htmlFor="category-order" error={form.formState.errors.displayOrder?.message}>
        <Input id="category-order" type="number" {...form.register("displayOrder", { valueAsNumber: true })} />
      </FormField>
      <TranslationsEditor
        idPrefix="category"
        fields={categoryTranslationFields}
        value={translations}
        onChange={(value) => form.setValue("translations", value, { shouldDirty: true })}
      />
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("active")} />
        {t("Active")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save category"}
        </Button>
      </div>
    </form>
  );
}

export function BrandForm({
  brand,
  pending,
  onSubmit,
  onCancel,
}: {
  brand?: Brand;
  pending?: boolean;
  onSubmit: (input: UpsertBrandInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<BrandFormValues>({
    resolver: zodResolver(brandFormSchema),
    defaultValues: {
      name: brand?.name ?? "",
      slug: brand?.slug ?? "",
      description: brand?.description ?? "",
      active: brand?.active ?? true,
      displayOrder: brand?.displayOrder ?? 0,
    },
  });

  useEffect(() => {
    form.reset({
      name: brand?.name ?? "",
      slug: brand?.slug ?? "",
      description: brand?.description ?? "",
      active: brand?.active ?? true,
      displayOrder: brand?.displayOrder ?? 0,
    });
  }, [brand, form]);
  const { t } = useI18n();

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <FormField label="Name" htmlFor="brand-name" error={form.formState.errors.name?.message}>
        <Input id="brand-name" {...form.register("name")} />
      </FormField>
      <FormField label="Slug" htmlFor="brand-slug" error={form.formState.errors.slug?.message}>
        <div className="flex gap-2">
          <Input id="brand-slug" {...form.register("slug")} />
          <Button
            type="button"
            variant="outline"
            onClick={() => form.setValue("slug", slugify(form.getValues("name")), { shouldValidate: true })}
          >
            Slug
          </Button>
        </div>
      </FormField>
      <FormField label="Description" htmlFor="brand-description" error={form.formState.errors.description?.message}>
        <Textarea id="brand-description" {...form.register("description")} />
      </FormField>
      <FormField label="Display order" htmlFor="brand-order" error={form.formState.errors.displayOrder?.message}>
        <Input id="brand-order" type="number" {...form.register("displayOrder", { valueAsNumber: true })} />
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
          {pending ? "Saving..." : "Save brand"}
        </Button>
      </div>
    </form>
  );
}
