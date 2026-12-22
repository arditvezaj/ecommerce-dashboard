import type { ProductVariant } from "@/types/domain";

/** One variant per line; price and barcode are optional and may be left off. */
export const VARIANT_LINE_FORMAT = "Name|SKU|size|color|stock|price|barcode";

export function variantToLine(variant: ProductVariant) {
  const columns = [
    variant.name,
    variant.sku,
    variant.size ?? "",
    variant.color ?? "",
    String(variant.stockQuantity),
  ];

  if (variant.price != null || variant.barcode) {
    columns.push(variant.price == null ? "" : String(variant.price), variant.barcode ?? "");
  }

  return columns.join("|");
}

/**
 * The variants typed in the product form. A line without the price and barcode
 * columns keeps the saved ones (matched by SKU), so saving never drops them.
 */
export function parseVariants(
  value: string | undefined,
  existing: readonly ProductVariant[] = [],
): ProductVariant[] {
  const lines = value?.split("\n").map((line) => line.trim()).filter(Boolean) ?? [];
  const savedBySku = new Map(existing.map((variant) => [variant.sku, variant]));

  return lines.map((line, index) => {
    const [name = `Variant ${index + 1}`, sku = `SKU-${index + 1}`, size, color, stock = "0", price, barcode] = line
      .split("|")
      .map((column) => column.trim());
    const saved = savedBySku.get(sku);
    const parsedPrice = price ? Number.parseFloat(price.replace(",", ".")) : Number.NaN;

    return {
      id: saved?.id ?? crypto.randomUUID(),
      name,
      sku,
      size: size || undefined,
      color: color || undefined,
      stockQuantity: Number.parseInt(stock, 10) || 0,
      price: price === undefined ? saved?.price : Number.isFinite(parsedPrice) ? parsedPrice : null,
      barcode: barcode === undefined ? saved?.barcode : barcode || null,
    };
  });
}
