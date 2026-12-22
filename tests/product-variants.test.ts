import { describe, expect, it } from "vitest";
import { parseVariants, variantToLine } from "@/lib/product-variants";

const saved = { id: "v1", name: "Black", sku: "SKU-1", size: "M", stockQuantity: 4, price: 12.5, barcode: "123" };

describe("product variants text", () => {
  it("round-trips price and barcode", () => {
    expect(parseVariants(variantToLine(saved))[0]).toMatchObject({ sku: "SKU-1", price: 12.5, barcode: "123", stockQuantity: 4 });
  });

  it("keeps the saved price and barcode when their columns are missing", () => {
    expect(parseVariants("Black|SKU-1|M||9", [saved])[0]).toMatchObject({ id: "v1", stockQuantity: 9, price: 12.5, barcode: "123" });
  });

  it("clears them when the columns are emptied", () => {
    expect(parseVariants("Black|SKU-1|M||9||", [saved])[0]).toMatchObject({ price: null, barcode: null });
  });
});
