"use client";

import { Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/shared/error-state";
import { useProductSearch } from "@/features/products/hooks/use-products";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useI18n } from "@/i18n/i18n-provider";
import type { EntityId, Product, ProductVariant } from "@/types/domain";

/** A product (or one of its variants) on an order, purchase order, transfer... */
export type ProductLine = {
  productId: EntityId;
  variantId: EntityId | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice?: number;
  unitCost?: number;
};

export const productLineKey = (line: Pick<ProductLine, "productId" | "variantId">) =>
  `${line.productId}:${line.variantId ?? ""}`;

const toLine = (product: Product, variant?: ProductVariant): ProductLine => ({
  productId: product.id,
  variantId: variant?.id ?? null,
  name: variant ? `${product.name} (${variant.name})` : product.name,
  sku: variant?.sku ?? product.sku,
  quantity: 1,
  unitPrice: variant?.price ?? product.discountPrice ?? product.basePrice,
  unitCost: product.costPrice ?? undefined,
});

/** Finds products by name or SKU; products with variants offer each variant. */
export function ProductPicker({
  onPick,
  disabled,
  searchId = "product-search",
  wholeProducts = false,
}: {
  onPick: (line: ProductLine) => void;
  disabled?: boolean;
  searchId?: string;
  /** Offer the product itself instead of its variants. */
  wholeProducts?: boolean;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const term = useDebouncedValue(search.trim());
  const productsQuery = useProductSearch(term);
  const options = (productsQuery.data ?? []).flatMap((product) =>
    product.variants.length && !wholeProducts
      ? product.variants.map((variant) => ({ line: toLine(product, variant), stock: variant.stockQuantity }))
      : [{ line: toLine(product), stock: product.stockQuantity }],
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={searchId}
          type="search"
          className="pl-9"
          placeholder="Search products by name or SKU..."
          aria-label="Search products by name or SKU..."
          value={search}
          disabled={disabled}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            // Enter must not submit the form around it.
            if (event.key === "Enter") {
              event.preventDefault();
            }
          }}
        />
      </div>
      {productsQuery.isError ? <ErrorState error={productsQuery.error} /> : null}
      {search.trim() && term && productsQuery.data ? (
        <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {options.map(({ line, stock }) => (
            <li key={productLineKey(line)}>
              <button
                type="button"
                disabled={disabled}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => {
                  onPick(line);
                  setSearch("");
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{line.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {line.sku} · {t("In stock")}: {stock}
                  </span>
                </span>
                <Plus className="h-4 w-4 shrink-0 text-primary" />
              </button>
            </li>
          ))}
          {options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">{t("No products found.")}</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

/** Product lines with quantities (and unit costs), and a search to add more. */
export function ProductLinesEditor({
  lines,
  onChange,
  disabled,
  withCost = false,
  maxQuantity = 99,
  searchId,
}: {
  lines: readonly ProductLine[];
  onChange: (lines: ProductLine[]) => void;
  disabled?: boolean;
  withCost?: boolean;
  maxQuantity?: number;
  searchId?: string;
}) {
  const { t } = useI18n();
  const update = (key: string, patch: Partial<ProductLine>) =>
    onChange(lines.map((line) => (productLineKey(line) === key ? { ...line, ...patch } : line)));
  const add = (added: ProductLine) => {
    const key = productLineKey(added);
    const existing = lines.find((line) => productLineKey(line) === key);
    if (existing) {
      update(key, { quantity: Math.min(existing.quantity + 1, maxQuantity) });
    } else {
      onChange([...lines, added]);
    }
  };

  return (
    <div className="space-y-3">
      <ProductPicker onPick={add} disabled={disabled} searchId={searchId} />
      {lines.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          {t("No products added yet.")}
        </p>
      ) : (
        <ul className="space-y-2">
          {lines.map((line) => {
            const key = productLineKey(line);
            return (
              <li
                key={key}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-border px-3 py-2"
              >
                <div className="min-w-40 flex-1">
                  <p className="text-sm font-medium">{line.name}</p>
                  <p className="text-xs text-muted-foreground">{line.sku}</p>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  {t("Quantity")}
                  <Input
                    type="number"
                    min={1}
                    max={maxQuantity}
                    required
                    className="h-9 w-20"
                    aria-label={`${t("Quantity")}: ${line.name}`}
                    value={Number.isNaN(line.quantity) ? "" : line.quantity}
                    disabled={disabled}
                    onChange={(event) => update(key, { quantity: event.target.valueAsNumber })}
                  />
                </label>
                {withCost ? (
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    {t("Unit cost")}
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      className="h-9 w-28"
                      aria-label={`${t("Unit cost")}: ${line.name}`}
                      value={line.unitCost === undefined || Number.isNaN(line.unitCost) ? "" : line.unitCost}
                      disabled={disabled}
                      onChange={(event) => update(key, { unitCost: event.target.valueAsNumber })}
                    />
                  </label>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-danger"
                  aria-label={`${t("Remove")}: ${line.name}`}
                  disabled={disabled}
                  onClick={() => onChange(lines.filter((item) => productLineKey(item) !== key))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Quantities typed by hand can be empty, fractional or out of range. */
export function linesAreValid(lines: readonly ProductLine[], maxQuantity = 99) {
  return (
    lines.length > 0 &&
    lines.every((line) => Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= maxQuantity)
  );
}
