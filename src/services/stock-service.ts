import { asBulkActionResult, buildListQuery, requestJson } from "@/services/api-client";
import { platformListQuery, type PlatformListRequest } from "@/services/settings-service";
import type { BulkActionResult, PageRequest, PaginatedResponse } from "@/types/api";
import type {
  EntityId,
  PurchaseOrder,
  PurchaseOrderStatus,
  StockTransfer,
  Stocktake,
  StocktakeDetail,
  Supplier,
} from "@/types/domain";

export type SupplierSortField = "name" | "createdAt";
export type SupplierListRequest = PlatformListRequest<SupplierSortField>;
export type UpsertSupplierInput = Omit<Supplier, "id" | "createdAt" | "updatedAt" | "_count">;

export type PurchaseOrderListRequest = PageRequest & {
  status?: PurchaseOrderStatus | "all";
  supplierId?: EntityId | "all";
};

export type StockLineInput = { productId: EntityId; variantId?: EntityId; quantity: number };

export type UpsertPurchaseOrderInput = {
  supplierId: EntityId;
  warehouseId: EntityId;
  expectedAt?: string | null;
  notes?: string | null;
  items: Array<StockLineInput & { unitCost: number }>;
};

export type ReceivePurchaseOrderInput = {
  items: Array<{ itemId: EntityId; quantity: number }>;
  /** Also make the paid price the products' cost price. */
  updateCostPrices: boolean;
};

export type CreateTransferInput = {
  fromWarehouseId: EntityId;
  toWarehouseId: EntityId;
  note?: string;
  items: StockLineInput[];
};

export type StockCount = { itemId: EntityId; counted: number };

/** The API takes at most this many counts per request. */
const COUNTS_PER_REQUEST = 500;

const purchasePath = (id: EntityId, action = "") => `/purchase-orders/${encodeURIComponent(id)}${action}`;
const stocktakePath = (id: EntityId, action = "") => `/stocktakes/${encodeURIComponent(id)}${action}`;

export const stockService = {
  async listSuppliers(request: SupplierListRequest): Promise<PaginatedResponse<Supplier>> {
    return requestJson<PaginatedResponse<Supplier>>({ path: "/suppliers", query: platformListQuery(request) });
  },

  async createSupplier(input: UpsertSupplierInput): Promise<Supplier> {
    return requestJson<Supplier, UpsertSupplierInput>({ method: "POST", path: "/suppliers", body: input });
  },

  async updateSupplier(supplierId: EntityId, input: UpsertSupplierInput): Promise<Supplier> {
    return requestJson<Supplier, UpsertSupplierInput>({
      method: "PATCH",
      path: `/suppliers/${encodeURIComponent(supplierId)}`,
      body: input,
    });
  },

  async deleteSupplier(supplierId: EntityId): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/suppliers/${encodeURIComponent(supplierId)}`,
    });
    return asBulkActionResult(response, [supplierId]);
  },

  async listPurchaseOrders(request: PurchaseOrderListRequest): Promise<PaginatedResponse<PurchaseOrder>> {
    return requestJson<PaginatedResponse<PurchaseOrder>>({ path: "/purchase-orders", query: buildListQuery(request) });
  },

  async purchaseOrder(id: EntityId): Promise<PurchaseOrder> {
    return requestJson<PurchaseOrder>({ path: purchasePath(id) });
  },

  async createPurchaseOrder(input: UpsertPurchaseOrderInput): Promise<PurchaseOrder> {
    return requestJson<PurchaseOrder, UpsertPurchaseOrderInput>({
      method: "POST",
      path: "/purchase-orders",
      body: input,
    });
  },

  /** Drafts only. */
  async updatePurchaseOrder(id: EntityId, input: UpsertPurchaseOrderInput): Promise<PurchaseOrder> {
    return requestJson<PurchaseOrder, UpsertPurchaseOrderInput>({
      method: "PATCH",
      path: purchasePath(id),
      body: input,
    });
  },

  async orderPurchaseOrder(id: EntityId): Promise<PurchaseOrder> {
    return requestJson<PurchaseOrder>({ method: "POST", path: purchasePath(id, "/order") });
  },

  async receivePurchaseOrder(id: EntityId, input: ReceivePurchaseOrderInput): Promise<PurchaseOrder> {
    return requestJson<PurchaseOrder, ReceivePurchaseOrderInput>({
      method: "POST",
      path: purchasePath(id, "/receive"),
      body: input,
    });
  },

  /** Stops waiting for what has not arrived; received stock stays. */
  async cancelPurchaseOrder(id: EntityId): Promise<PurchaseOrder> {
    return requestJson<PurchaseOrder>({ method: "POST", path: purchasePath(id, "/cancel") });
  },

  async listTransfers(request: PageRequest): Promise<PaginatedResponse<StockTransfer>> {
    return requestJson<PaginatedResponse<StockTransfer>>({ path: "/stock-transfers", query: buildListQuery(request) });
  },

  async createTransfer(input: CreateTransferInput): Promise<StockTransfer> {
    return requestJson<StockTransfer, CreateTransferInput>({ method: "POST", path: "/stock-transfers", body: input });
  },

  async listStocktakes(request: PageRequest): Promise<PaginatedResponse<Stocktake>> {
    return requestJson<PaginatedResponse<Stocktake>>({ path: "/stocktakes", query: buildListQuery(request) });
  },

  async stocktake(id: EntityId): Promise<StocktakeDetail> {
    return requestJson<StocktakeDetail>({ path: stocktakePath(id) });
  },

  async createStocktake(input: { warehouseId: EntityId; note?: string }): Promise<Stocktake> {
    return requestJson<Stocktake, { warehouseId: EntityId; note?: string }>({
      method: "POST",
      path: "/stocktakes",
      body: input,
    });
  },

  async saveCounts(id: EntityId, counts: readonly StockCount[]): Promise<void> {
    for (let start = 0; start < counts.length; start += COUNTS_PER_REQUEST) {
      await requestJson<unknown, { counts: StockCount[] }>({
        method: "PATCH",
        path: stocktakePath(id, "/counts"),
        body: { counts: counts.slice(start, start + COUNTS_PER_REQUEST) },
      });
    }
  },

  /** Books the differences into stock. */
  async completeStocktake(id: EntityId): Promise<StocktakeDetail> {
    return requestJson<StocktakeDetail>({ method: "POST", path: stocktakePath(id, "/complete") });
  },

  async cancelStocktake(id: EntityId): Promise<StocktakeDetail> {
    return requestJson<StocktakeDetail>({ method: "POST", path: stocktakePath(id, "/cancel") });
  },
};
