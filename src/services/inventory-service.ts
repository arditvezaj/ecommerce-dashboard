import {
  buildListQuery,
  collectionData,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { CsvExportResponse, PaginatedResponse } from "@/types/api";
import type {
  EntityId,
  InventoryItem,
  StockAdjustmentReason,
  StockMovement,
  Warehouse,
} from "@/types/domain";

export type InventorySortField = "productName" | "sku" | "currentStock" | "incomingStock" | "updatedAt";

export type InventoryListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: InventorySortField; direction: "asc" | "desc" };
  warehouseId?: EntityId | "all";
  lowStockOnly?: boolean;
};

export type StockAdjustmentInput = {
  productId: EntityId;
  variantId?: EntityId;
  warehouseId: EntityId;
  quantity: number;
  reason: StockAdjustmentReason;
  note?: string;
  actorUserId: EntityId;
};

export const inventoryService = {
  async list(request: InventoryListRequest): Promise<PaginatedResponse<InventoryItem>> {
    const query = buildListQuery({
      ...request,
      sort: request.sort?.field === "updatedAt" ? request.sort : undefined,
    });

    return requestJson<PaginatedResponse<InventoryItem>>({
      path: "/inventory",
      query,
    });
  },

  async listWarehouses(): Promise<Warehouse[]> {
    const response = await requestJson<PaginatedResponse<Warehouse> | Warehouse[]>({
      path: "/inventory/warehouses",
    });

    return collectionData(response);
  },

  async listMovements(productId?: EntityId): Promise<StockMovement[]> {
    const response = await requestJson<PaginatedResponse<StockMovement> | StockMovement[]>({
      path: "/inventory/movements",
      query: { productId },
    });

    return collectionData(response);
  },

  async adjustStock(input: StockAdjustmentInput): Promise<StockMovement> {
    return requestJson<StockMovement, StockAdjustmentInput>({
      method: "POST",
      path: "/inventory/adjustments",
      body: input,
    });
  },

  async exportCsv(request: InventoryListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/inventory/export", listQueryBody(request));
  },
};
