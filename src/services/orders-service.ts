import {
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { EntityId, Order, OrderStatus } from "@/types/domain";

export type OrderSortField = "orderNumber" | "status" | "paymentStatus" | "total" | "createdAt";

export type OrderListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: OrderSortField; direction: "asc" | "desc" };
  statuses?: readonly OrderStatus[];
};

export const ordersService = {
  async list(request: OrderListRequest): Promise<PaginatedResponse<Order>> {
    return requestJson<PaginatedResponse<Order>>({
      path: "/orders",
      query: buildListQuery(request),
    });
  },

  async detail(orderId: EntityId): Promise<Order> {
    return requestJson<Order>({
      path: `/orders/${encodeURIComponent(orderId)}`,
    });
  },

  async updateStatus(orderId: EntityId, status: OrderStatus, internalNotes?: string): Promise<Order> {
    return requestJson<Order, { status: OrderStatus; internalNotes?: string }>({
      method: "PATCH",
      path: `/orders/${encodeURIComponent(orderId)}/status`,
      body: { status, internalNotes },
    });
  },

  async cancel(orderId: EntityId): Promise<Order> {
    return requestJson<Order, { internalNotes: string }>({
      method: "POST",
      path: `/orders/${encodeURIComponent(orderId)}/cancel`,
      body: { internalNotes: "Order cancelled from dashboard." },
    });
  },

  async refund(orderId: EntityId): Promise<Order> {
    return requestJson<Order, { internalNotes: string }>({
      method: "POST",
      path: `/orders/${encodeURIComponent(orderId)}/refund`,
      body: { internalNotes: "Refund issued from dashboard." },
    });
  },

  async exportCsv(request: OrderListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/orders/export", listQueryBody(request));
  },
};
