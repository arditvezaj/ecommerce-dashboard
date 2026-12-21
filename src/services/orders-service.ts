import {
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestFile,
  requestJson,
  type FileDownload,
} from "@/services/api-client";
import type { CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { EntityId, Order, OrderStatus, PaymentStatus } from "@/types/domain";

export type OrderSortField = "orderNumber" | "status" | "paymentStatus" | "total" | "createdAt";

export type OrderListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: OrderSortField; direction: "asc" | "desc" };
  statuses?: readonly OrderStatus[];
  paymentStatus?: PaymentStatus | "all";
  /** True: only orders with an open refund request. False is not sent (all orders). */
  refundRequested?: boolean;
};

export const ordersService = {
  async list(request: OrderListRequest): Promise<PaginatedResponse<Order>> {
    return requestJson<PaginatedResponse<Order>>({
      path: "/orders",
      query: buildListQuery(request),
    });
  },

  /** Number of orders with an open refund request (managers' approval queue). */
  async refundRequestCount(): Promise<number> {
    const response = await requestJson<PaginatedResponse<Order>>({
      path: "/orders",
      query: { refundRequested: true, page: 1, pageSize: 1 },
    });
    return response.meta.totalItems;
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

  /** Refunds the order; also closes an open refund request. */
  async refund(orderId: EntityId): Promise<Order> {
    return requestJson<Order, { internalNotes: string }>({
      method: "POST",
      path: `/orders/${encodeURIComponent(orderId)}/refund`,
      body: { internalNotes: "Refund issued from dashboard." },
    });
  },

  /** Asks a manager to refund the order (orders:update without orders:approve). */
  async requestRefund(orderId: EntityId, reason: string): Promise<Order> {
    return requestJson<Order, { reason: string }>({
      method: "POST",
      path: `/orders/${encodeURIComponent(orderId)}/refund-request`,
      body: { reason },
    });
  },

  /** Closes an open refund request without refunding; the note goes on the timeline. */
  async declineRefundRequest(orderId: EntityId, note?: string): Promise<Order> {
    return requestJson<Order, { reason?: string }>({
      method: "POST",
      path: `/orders/${encodeURIComponent(orderId)}/refund-request/decline`,
      body: note ? { reason: note } : {},
    });
  },

  /** The invoice PDF the customer received (404 when the order has none). */
  async downloadInvoice(orderId: EntityId): Promise<FileDownload> {
    return requestFile({
      path: `/orders/${encodeURIComponent(orderId)}/invoice`,
    });
  },

  async exportCsv(request: OrderListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/orders/export", listQueryBody(request));
  },
};
