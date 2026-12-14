import {
  asBulkActionResult,
  buildListQuery,
  collectionData,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { BulkActionResult, CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { EntityId, Product, ProductStatus } from "@/types/domain";

export type ProductSortField = "name" | "sku" | "basePrice" | "stockQuantity" | "status" | "updatedAt";

export type ProductListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: ProductSortField; direction: "asc" | "desc" };
  status?: ProductStatus | "all";
  categoryId?: EntityId | "all";
  brandId?: EntityId | "all";
  lowStockOnly?: boolean;
};

export type UpsertProductInput = Omit<Product, "id" | "createdAt" | "updatedAt">;

export const productsService = {
  async list(request: ProductListRequest): Promise<PaginatedResponse<Product>> {
    return requestJson<PaginatedResponse<Product>>({
      path: "/products",
      query: buildListQuery(request),
    });
  },

  async listAll(): Promise<Product[]> {
    const response = await requestJson<PaginatedResponse<Product> | Product[]>({
      path: "/products/all",
    });

    return collectionData(response);
  },

  async create(input: UpsertProductInput): Promise<Product> {
    return requestJson<Product, UpsertProductInput>({
      method: "POST",
      path: "/products",
      body: input,
    });
  },

  async update(productId: EntityId, input: UpsertProductInput): Promise<Product> {
    return requestJson<Product, UpsertProductInput>({
      method: "PATCH",
      path: `/products/${encodeURIComponent(productId)}`,
      body: input,
    });
  },

  async delete(productId: EntityId): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/products/${encodeURIComponent(productId)}`,
    });

    return asBulkActionResult(response, [productId]);
  },

  async bulkDelete(productIds: readonly EntityId[]): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult, { productIds: readonly EntityId[] }>({
      method: "POST",
      path: "/products/bulk-delete",
      body: { productIds },
    });

    return asBulkActionResult(response, productIds);
  },

  async bulkUpdateStatus(
    productIds: readonly EntityId[],
    status: ProductStatus,
  ): Promise<BulkActionResult> {
    const response = await requestJson<
      BulkActionResult,
      { productIds: readonly EntityId[]; status: ProductStatus }
    >({
      method: "POST",
      path: "/products/bulk-status",
      body: { productIds, status },
    });

    return asBulkActionResult(response, productIds);
  },

  async exportCsv(request: ProductListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/products/export", listQueryBody(request));
  },
};
