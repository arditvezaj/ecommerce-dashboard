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
import { slugify } from "@/lib/utils";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { productFormSchema, type ProductFormValues } from "@/schemas/product";
import type { UpsertProductInput } from "@/services/products-service";
import type { Brand, Category, Product, ProductVariant } from "@/types/domain";

const variantToLine = (variant: ProductVariant) =>
  [variant.name, variant.sku, variant.size ?? "", variant.color ?? "", String(variant.stockQuantity)].join("|");

const imageValueToArray = (value: string | undefined) =>
  value
    ?.split("\n")
    .map((url) => url.trim())
    .filter(Boolean) ?? [];

const productToFormValues = (product?: Product): ProductFormValues => ({
  name: product?.name ?? "",
  slug: product?.slug ?? "",
  sku: product?.sku ?? "",
  description: product?.description ?? "",
  shortDescription: product?.shortDescription ?? "",
  categoryId: product?.categoryId ?? "",
  subcategoryId: product?.subcategoryId ?? "",
  brandId: product?.brandId ?? "",
  basePrice: product?.basePrice ?? 0,
  discountPrice: product?.discountPrice,
  costPrice: product?.costPrice ?? 0,
  taxRate: product?.taxRate ?? 8,
  imageUrls: product?.images.map((image) => image.url).join("\n") ?? "/next.svg",
  variantsText: product?.variants.map(variantToLine).join("\n") ?? "Default|SKU-DEFAULT|||0",
  stockQuantity: product?.stockQuantity ?? 0,
  lowStockThreshold: product?.lowStockThreshold ?? 5,
  availability: product?.availability ?? "available",
  status: product?.status ?? "draft",
  featured: product?.featured ?? false,
  seoTitle: product?.seoTitle ?? "",
  seoDescription: product?.seoDescription ?? "",
});

const parseVariants = (value: string | undefined): ProductVariant[] => {
  const lines = value?.split("\n").map((line) => line.trim()).filter(Boolean) ?? [];

  return lines.map((line, index) => {
    const [name = `Variant ${index + 1}`, sku = `SKU-${index + 1}`, size, color, stock = "0"] =
      line.split("|");
    return {
      id: crypto.randomUUID(),
      name,
      sku,
      size: size || undefined,
      color: color || undefined,
      stockQuantity: Number.parseInt(stock, 10) || 0,
    };
  });
};

const formValuesToProductInput = (values: ProductFormValues): UpsertProductInput => {
  const variants = parseVariants(values.variantsText);
  const stockQuantity =
    variants.length > 0
      ? variants.reduce((total, variant) => total + variant.stockQuantity, 0)
      : values.stockQuantity;

  return {
    name: values.name,
    slug: values.slug,
    sku: values.sku,
    description: values.description,
    shortDescription: values.shortDescription,
    categoryId: values.categoryId,
    subcategoryId: values.subcategoryId || undefined,
    brandId: values.brandId,
    basePrice: values.basePrice,
    discountPrice: values.discountPrice && values.discountPrice > 0 ? values.discountPrice : undefined,
    costPrice: values.costPrice,
    taxRate: values.taxRate,
    images: values.imageUrls
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean)
      .map((url, index) => ({ id: crypto.randomUUID(), url, alt: `${values.name} image ${index + 1}` })),
    variants,
    stockQuantity,
    lowStockThreshold: values.lowStockThreshold,
    availability: stockQuantity === 0 ? "unavailable" : values.availability,
    status: stockQuantity === 0 ? "out-of-stock" : values.status,
    featured: values.featured,
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
  };
};

export function ProductForm({
  product,
  categories,
  brands,
  pending,
  onSubmit,
  onCancel,
}: {
  product?: Product;
  categories: readonly Category[];
  brands: readonly Brand[];
  pending?: boolean;
  onSubmit: (input: UpsertProductInput) => Promise<void> | void;
  onCancel: () => void;
}) {
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: productToFormValues(product),
  });
  const imageUrls = useWatch({ control: form.control, name: "imageUrls" });
  const { t } = useI18n();

  useUnsavedChanges(form.formState.isDirty && !form.formState.isSubmitting);

  useEffect(() => {
    form.reset(productToFormValues(product));
  }, [form, product]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(formValuesToProductInput(values));
    form.reset(values);
  });

  const generateSlug = () => {
    const name = form.getValues("name");
    if (name) {
      form.setValue("slug", slugify(name), { shouldDirty: true, shouldValidate: true });
    }
  };

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
          <Input id="name" {...form.register("name")} />
        </FormField>
        <FormField label="Slug" htmlFor="slug" error={form.formState.errors.slug?.message}>
          <div className="flex gap-2">
            <Input id="slug" {...form.register("slug")} />
            <Button type="button" variant="outline" onClick={generateSlug}>
              Slug
            </Button>
          </div>
        </FormField>
        <FormField label="SKU" htmlFor="sku" error={form.formState.errors.sku?.message}>
          <Input id="sku" {...form.register("sku")} />
        </FormField>
        <FormField label="Brand" htmlFor="brandId" error={form.formState.errors.brandId?.message}>
          <Select id="brandId" {...form.register("brandId")}>
            <option value="">Select brand</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Category" htmlFor="categoryId" error={form.formState.errors.categoryId?.message}>
          <Select id="categoryId" {...form.register("categoryId")}>
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.parentId ? " - " : ""}
                {category.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Subcategory" htmlFor="subcategoryId" error={form.formState.errors.subcategoryId?.message}>
          <Select id="subcategoryId" {...form.register("subcategoryId")}>
            <option value="">None</option>
            {categories
              .filter((category) => category.parentId)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </Select>
        </FormField>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <FormField label="Base price" htmlFor="basePrice" error={form.formState.errors.basePrice?.message}>
          <Input id="basePrice" type="number" step="0.01" {...form.register("basePrice", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Discount price" htmlFor="discountPrice" error={form.formState.errors.discountPrice?.message}>
          <Input
            id="discountPrice"
            type="number"
            step="0.01"
            {...form.register("discountPrice", {
              setValueAs: (value) => (value === "" ? undefined : Number(value)),
            })}
          />
        </FormField>
        <FormField label="Cost price" htmlFor="costPrice" error={form.formState.errors.costPrice?.message}>
          <Input id="costPrice" type="number" step="0.01" {...form.register("costPrice", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Tax rate (%)" htmlFor="taxRate" error={form.formState.errors.taxRate?.message}>
          <Input id="taxRate" type="number" step="0.01" {...form.register("taxRate", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Stock quantity" htmlFor="stockQuantity" error={form.formState.errors.stockQuantity?.message}>
          <Input id="stockQuantity" type="number" {...form.register("stockQuantity", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Low stock threshold" htmlFor="lowStockThreshold" error={form.formState.errors.lowStockThreshold?.message}>
          <Input id="lowStockThreshold" type="number" {...form.register("lowStockThreshold", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Status" htmlFor="status" error={form.formState.errors.status?.message}>
          <Select id="status" {...form.register("status")}>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="out-of-stock">Out of stock</option>
          </Select>
        </FormField>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Availability" htmlFor="availability" error={form.formState.errors.availability?.message}>
          <Select id="availability" {...form.register("availability")}>
            <option value="available">Available</option>
            <option value="backorder">Backorder</option>
            <option value="unavailable">Unavailable</option>
          </Select>
        </FormField>
        <FormField label="SEO title" htmlFor="seoTitle" error={form.formState.errors.seoTitle?.message}>
          <Input id="seoTitle" {...form.register("seoTitle")} />
        </FormField>
      </div>
      <FormField label="Short description" htmlFor="shortDescription" error={form.formState.errors.shortDescription?.message}>
        <Input id="shortDescription" {...form.register("shortDescription")} />
      </FormField>
      <FormField label="Description" htmlFor="description" error={form.formState.errors.description?.message}>
        <Textarea id="description" {...form.register("description")} />
      </FormField>
      <FormField label="Product images" htmlFor="imageUrls" error={form.formState.errors.imageUrls?.message}>
        <ImageUploader
          label="Product images"
          multiple
          value={imageValueToArray(imageUrls)}
          onChange={(images) =>
            form.setValue("imageUrls", images.join("\n"), {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
      </FormField>
      <FormField label="Variants" htmlFor="variantsText" error={form.formState.errors.variantsText?.message}>
        <Textarea
          id="variantsText"
          placeholder="Name|SKU|size|color|stock"
          {...form.register("variantsText")}
        />
      </FormField>
      <FormField label="SEO description" htmlFor="seoDescription" error={form.formState.errors.seoDescription?.message}>
        <Textarea id="seoDescription" {...form.register("seoDescription")} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox {...form.register("featured")} />
        {t("Featured product")}
      </label>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || form.formState.isSubmitting}>
          {pending || form.formState.isSubmitting ? "Saving..." : product ? "Save product" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
