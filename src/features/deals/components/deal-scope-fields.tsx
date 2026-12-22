"use client";

import { X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { ProductPicker } from "@/components/shared/product-lines";
import { useCategories } from "@/features/categories/hooks/use-catalog";
import { useAllProducts } from "@/features/products/hooks/use-products";
import { useI18n } from "@/i18n/i18n-provider";
import type { EntityId } from "@/types/domain";

/** Which products and categories a deal applies to; nothing chosen means all. */
export function DealScopeFields({
  productIds,
  categoryIds,
  onProductsChange,
  onCategoriesChange,
}: {
  productIds: readonly EntityId[];
  categoryIds: readonly EntityId[];
  onProductsChange: (ids: EntityId[]) => void;
  onCategoriesChange: (ids: EntityId[]) => void;
}) {
  const { t } = useI18n();
  const products = useAllProducts().data;
  const categories = useCategories().data;

  return (
    <fieldset className="space-y-4 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-medium">{t("Applies to")}</legend>
      <p className="text-xs text-muted-foreground">
        {t("Choose products, categories or both. With nothing chosen, the deal applies to everything.")}
      </p>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("Products")}</p>
        {productIds.length ? (
          <ul className="flex flex-wrap gap-2">
            {productIds.map((id) => {
              const name = products?.find((product) => product.id === id)?.name ?? t("Unknown product");
              return (
                <li key={id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs">
                  {name}
                  <button
                    type="button"
                    className="cursor-pointer rounded-full p-0.5 hover:text-danger"
                    aria-label={`${t("Remove")}: ${name}`}
                    onClick={() => onProductsChange(productIds.filter((item) => item !== id))}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
        <ProductPicker
          wholeProducts
          searchId="deal-product"
          onPick={(line) => onProductsChange([...new Set([...productIds, line.productId])])}
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("Categories")}</p>
        <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
          {(categories ?? []).map((category) => (
            <label key={category.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={categoryIds.includes(category.id)}
                onChange={(event) =>
                  onCategoriesChange(
                    event.target.checked
                      ? [...categoryIds, category.id]
                      : categoryIds.filter((item) => item !== category.id),
                  )
                }
              />
              {category.name}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
