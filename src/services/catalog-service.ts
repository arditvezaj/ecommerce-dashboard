import { collectionData, requestJson } from "@/services/api-client";
import type { PaginatedResponse } from "@/types/api";
import type { Brand, Category, EntityId } from "@/types/domain";

export type UpsertCategoryInput = Omit<Category, "id" | "createdAt" | "updatedAt">;
export type UpsertBrandInput = Omit<Brand, "id" | "createdAt" | "updatedAt">;

export const catalogService = {
  async listCategories(): Promise<Category[]> {
    const response = await requestJson<PaginatedResponse<Category> | Category[]>({
      path: "/categories",
      query: {
        page: 1,
        pageSize: 100,
      },
    });

    return collectionData(response).sort((first, second) => first.displayOrder - second.displayOrder);
  },

  async createCategory(input: UpsertCategoryInput): Promise<Category> {
    return requestJson<Category, UpsertCategoryInput>({
      method: "POST",
      path: "/categories",
      body: input,
    });
  },

  async updateCategory(categoryId: EntityId, input: UpsertCategoryInput): Promise<Category> {
    return requestJson<Category, UpsertCategoryInput>({
      method: "PATCH",
      path: `/categories/${encodeURIComponent(categoryId)}`,
      body: input,
    });
  },

  async deleteCategory(categoryId: EntityId): Promise<void> {
    await requestJson<void>({
      method: "DELETE",
      path: `/categories/${encodeURIComponent(categoryId)}`,
    });
  },

  async listBrands(): Promise<Brand[]> {
    const response = await requestJson<PaginatedResponse<Brand> | Brand[]>({
      path: "/brands",
      query: {
        page: 1,
        pageSize: 100,
      },
    });

    return collectionData(response).sort((first, second) => first.displayOrder - second.displayOrder);
  },

  async createBrand(input: UpsertBrandInput): Promise<Brand> {
    return requestJson<Brand, UpsertBrandInput>({
      method: "POST",
      path: "/brands",
      body: input,
    });
  },

  async updateBrand(brandId: EntityId, input: UpsertBrandInput): Promise<Brand> {
    return requestJson<Brand, UpsertBrandInput>({
      method: "PATCH",
      path: `/brands/${encodeURIComponent(brandId)}`,
      body: input,
    });
  },

  async deleteBrand(brandId: EntityId): Promise<void> {
    await requestJson<void>({
      method: "DELETE",
      path: `/brands/${encodeURIComponent(brandId)}`,
    });
  },
};
