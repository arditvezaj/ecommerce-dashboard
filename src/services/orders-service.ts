import {
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestFile,
  requestJson,
  type FileDownload,
} from "@/services/api-client";
import type { CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { EntityId, Order, OrderSource, OrderStatus, PaymentStatus, ShipmentStatus } from "@/types/domain";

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
  /** True: only orders held by the approval threshold. */
  awaitingApproval?: boolean;
  assignedToId?: EntityId | "all";
  source?: OrderSource | "all";
  /** Created from (inclusive) and to (exclusive), ISO date-times. */
  from?: string;
  to?: string;
};

export type OrderLineInput = { productId: EntityId; variantId?: EntityId; quantity: number };

export type OrderAddressInput = {
  name: string;
  phone?: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postalCode?: string;
  country: string;
};

/** An order taken by staff: an existing customer, or a name with contact details. */
export type CreateOrderInput = {
  customerId?: EntityId;
  name?: string;
  email?: string;
  phone?: string;
  items: OrderLineInput[];
  shippingAddress: OrderAddressInput;
  shippingMethodId: EntityId;
  /** Offline methods only. */
  paymentMethodId: EntityId;
  couponCode?: string;
  note?: string;
};

export type EditOrderInput = {
  /** The complete new list of lines. */
  items?: OrderLineInput[];
  shippingAddress?: OrderAddressInput;
  shippingMethodId?: EntityId;
};

export type OrderItemQuantity = { orderItemId: EntityId; quantity: number };

export type TrackingInput = {
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string | null;
  note?: string;
};

export type RefundInput = {
  items?: OrderItemQuantity[];
  /** Exact amount instead of the calculated one. */
  amount?: number;
  includeShipping?: boolean;
  restock?: boolean;
  reason?: string;
};

const orderPath = (orderId: EntityId, suffix = "") => `/orders/${encodeURIComponent(orderId)}${suffix}`;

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

  /** `paymentReceived` with "delivered": the courier collected the cash. */
  async updateStatus(
    orderId: EntityId,
    status: OrderStatus,
    internalNotes?: string,
    paymentReceived?: boolean,
  ): Promise<Order> {
    return requestJson<Order, { status: OrderStatus; internalNotes?: string; paymentReceived?: boolean }>({
      method: "PATCH",
      path: `/orders/${encodeURIComponent(orderId)}/status`,
      body: { status, internalNotes, paymentReceived },
    });
  },

  async create(input: CreateOrderInput): Promise<Order> {
    return requestJson<Order, CreateOrderInput>({ method: "POST", path: "/orders", body: input });
  },

  /** Lines, address or delivery method, before payment and shipping; the API prices the order again. */
  async edit(orderId: EntityId, input: EditOrderInput): Promise<Order> {
    return requestJson<Order, EditOrderInput>({ method: "PATCH", path: orderPath(orderId), body: input });
  },

  /** Records cash or a bank transfer. */
  async markPaid(orderId: EntityId, input: { reference?: string; note?: string }): Promise<Order> {
    return requestJson<Order, { reference?: string; note?: string }>({
      method: "POST",
      path: orderPath(orderId, "/mark-paid"),
      body: input,
    });
  },

  async approve(orderId: EntityId, note?: string): Promise<Order> {
    return requestJson<Order, { note?: string }>({
      method: "POST",
      path: orderPath(orderId, "/approve"),
      body: { note },
    });
  },

  /** Null takes the order off whoever has it. */
  async assign(orderId: EntityId, userId: EntityId | null): Promise<Order> {
    return requestJson<Order, { userId: EntityId | null }>({
      method: "PATCH",
      path: orderPath(orderId, "/assignee"),
      body: { userId },
    });
  },

  async createShipment(
    orderId: EntityId,
    input: TrackingInput & { items: OrderItemQuantity[] },
  ): Promise<Order> {
    return requestJson<Order, TrackingInput & { items: OrderItemQuantity[] }>({
      method: "POST",
      path: orderPath(orderId, "/shipments"),
      body: input,
    });
  },

  async updateShipment(
    orderId: EntityId,
    shipmentId: EntityId,
    input: TrackingInput & { status?: ShipmentStatus },
  ): Promise<Order> {
    return requestJson<Order, TrackingInput & { status?: ShipmentStatus }>({
      method: "PATCH",
      path: orderPath(orderId, `/shipments/${encodeURIComponent(shipmentId)}`),
      body: input,
    });
  },

  /** Refunds part of a paid order; card payments go back through Stripe. */
  async refundPart(orderId: EntityId, input: RefundInput): Promise<Order> {
    const result = await requestJson<{ order: Order }, RefundInput>({
      method: "POST",
      path: orderPath(orderId, "/refunds"),
      body: input,
    });
    return result.order;
  },

  async downloadCreditNote(orderId: EntityId, refundId: EntityId): Promise<FileDownload> {
    return requestFile({ path: orderPath(orderId, `/refunds/${encodeURIComponent(refundId)}/credit-note`) });
  },

  /** For the whole order, or for one parcel. */
  async downloadPackingSlip(orderId: EntityId, shipmentId?: EntityId): Promise<FileDownload> {
    return requestFile({ path: orderPath(orderId, "/packing-slip"), query: { shipmentId } });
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
