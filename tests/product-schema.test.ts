import { describe, expect, it } from "vitest";
import { productFormSchema } from "@/schemas/product";

const validProduct = {
  name: "Precision Hop Unit",
  slug: "precision-hop-unit",
  sku: "HP-100",
  description: "A precision hop-up unit for reliable airsoft tuning and consistent adjustment.",
  shortDescription: "Precision hop-up unit.",
  categoryId: "cat-internals",
  subcategoryId: "",
  brandId: "brand-helix",
  basePrice: 40,
  discountPrice: 35,
  costPrice: 18,
  taxRate: 20,
  imageUrls: "/next.svg",
  variantsText: "Default|HP-100|||10",
  stockQuantity: 10,
  lowStockThreshold: 4,
  availability: "available",
  status: "active",
  featured: false,
  barcode: "",
  weightGrams: null,
  taxClass: "standard",
  translations: {},
  seoTitle: "Precision Hop Unit",
  seoDescription: "A precision hop-up unit for AEG platforms.",
};

describe("productFormSchema", () => {
  it("accepts a valid product form payload", () => {
    expect(productFormSchema.safeParse(validProduct).success).toBe(true);
  });

  it("rejects discounts that are not lower than the base price", () => {
    const result = productFormSchema.safeParse({
      ...validProduct,
      discountPrice: 45,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toContain("discountPrice");
  });
});
