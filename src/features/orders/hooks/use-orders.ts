"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  ordersService,
  type CreateOrderInput,
  type EditOrderInput,
  type OrderListRequest,
  type RefundInput,
} from "@/services/orders-service";
import { settingsService, type PaymentMethodSortField, type PlatformListRequest } from "@/services/settings-service";
import { storeService, type QuoteRequest } from "@/services/store-service";
import { usersService, type UserListRequest } from "@/services/users-service";
import type { EntityId, Order, OrderStatus } from "@/types/domain";

export function useOrders(request: OrderListRequest) {
  return useQuery({
    queryKey: queryKeys.orders.list(request),
    queryFn: () => ordersService.list(request),
  });
}

export function useOrderDetail(orderId?: EntityId) {
  return useQuery({
    queryKey: queryKeys.orders.detail(orderId ?? ""),
    queryFn: () => ordersService.detail(orderId ?? ""),
    enabled: Boolean(orderId),
  });
}

/** Open refund requests; only fetched for users who can answer them. */
export function useRefundRequestCount(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.orders.refundRequestCount(),
    queryFn: () => ordersService.refundRequestCount(),
    enabled,
    refetchInterval: 60_000,
  });
}

/** Name of a staff member by id; only fetched with users:view. */
export function useStaffMember(userId: EntityId | null | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.users.detail(userId ?? ""),
    queryFn: () => usersService.detail(userId ?? ""),
    enabled: enabled && Boolean(userId),
    staleTime: 5 * 60_000,
  });
}

const paymentMethodsRequest: PlatformListRequest<PaymentMethodSortField> = {
  page: 1,
  pageSize: 100,
  active: "all",
};

/** Payment methods by id, to name an order's method; only fetched with payments:view. */
export function usePaymentMethodLookup(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.settings.list("payments", paymentMethodsRequest),
    queryFn: () => settingsService.listPaymentMethods(paymentMethodsRequest),
    enabled,
    staleTime: 5 * 60_000,
    select: (response) => new Map(response.data.map((method) => [method.id, method])),
  });
}

/** Payment methods the shop offers, for orders taken by staff. */
export function useCheckoutOptions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.checkoutOptions(),
    queryFn: storeService.checkoutOptions,
    enabled,
    staleTime: 5 * 60_000,
  });
}

/** What the shop charges for these lines; null while there is nothing to price. */
export function useQuote(request: QuoteRequest | null) {
  return useQuery({
    queryKey: queryKeys.orders.quote("quote", request),
    queryFn: () => storeService.quote(request as QuoteRequest),
    enabled: request !== null,
    placeholderData: keepPreviousData,
  });
}

/** Delivery methods with their price for these lines and this address. */
export function useShippingOptions(request: QuoteRequest | null) {
  return useQuery({
    queryKey: queryKeys.orders.quote("shipping", request),
    queryFn: () => storeService.shippingOptions(request as QuoteRequest),
    enabled: request !== null,
    placeholderData: keepPreviousData,
  });
}

/** Active staff to assign orders to; only fetched with users:view. */
export function useStaffOptions(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.users.list(staffRequest),
    queryFn: () => usersService.list(staffRequest),
    enabled,
    staleTime: 5 * 60_000,
    select: (response) => response.data,
  });
}

const staffRequest: UserListRequest = {
  page: 1,
  pageSize: 100,
  accountStatus: "active",
  sort: { field: "name", direction: "asc" },
};

/** Refreshes everything an order change can touch: stock, points, gift cards, returns, figures. */
export function useRefreshOrders() {
  const queryClient = useQueryClient();

  return () => {
    for (const queryKey of [
      queryKeys.orders.lists(),
      queryKeys.returns.all(),
      queryKeys.inventory.lists(),
      queryKeys.inventory.movements(),
      queryKeys.products.lists(),
      queryKeys.customers.all(),
      queryKeys.dashboard.all(),
    ]) {
      queryClient.invalidateQueries({ queryKey });
    }
  };
}

export function useOrderMutations() {
  const queryClient = useQueryClient();
  const refreshOrders = useRefreshOrders();
  const onSuccess = (order: Order) => {
    // The answer is the new state, so an open detail never shows an action that is no longer possible.
    queryClient.setQueryData(queryKeys.orders.detail(order.id), order);
    refreshOrders();
  };

  return {
    createOrder: useMutation({
      mutationFn: (input: CreateOrderInput) => ordersService.create(input),
      onSuccess,
    }),
    editOrder: useMutation({
      mutationFn: ({ orderId, input }: { orderId: EntityId; input: EditOrderInput }) =>
        ordersService.edit(orderId, input),
      onSuccess,
    }),
    markPaid: useMutation({
      mutationFn: ({ orderId, reference, note }: { orderId: EntityId; reference?: string; note?: string }) =>
        ordersService.markPaid(orderId, { reference, note }),
      onSuccess,
    }),
    approveOrder: useMutation({
      mutationFn: ({ orderId, note }: { orderId: EntityId; note?: string }) => ordersService.approve(orderId, note),
      onSuccess,
    }),
    assignOrder: useMutation({
      mutationFn: ({ orderId, userId }: { orderId: EntityId; userId: EntityId | null }) =>
        ordersService.assign(orderId, userId),
      onSuccess,
    }),
    createShipment: useMutation({
      mutationFn: ({ orderId, input }: { orderId: EntityId; input: Parameters<typeof ordersService.createShipment>[1] }) =>
        ordersService.createShipment(orderId, input),
      onSuccess,
    }),
    updateShipment: useMutation({
      mutationFn: ({
        orderId,
        shipmentId,
        input,
      }: {
        orderId: EntityId;
        shipmentId: EntityId;
        input: Parameters<typeof ordersService.updateShipment>[2];
      }) => ordersService.updateShipment(orderId, shipmentId, input),
      onSuccess,
    }),
    refundPart: useMutation({
      mutationFn: ({ orderId, input }: { orderId: EntityId; input: RefundInput }) =>
        ordersService.refundPart(orderId, input),
      onSuccess,
    }),
    updateStatus: useMutation({
      mutationFn: ({
        orderId,
        status,
        internalNotes,
        paymentReceived,
      }: {
        orderId: EntityId;
        status: OrderStatus;
        internalNotes?: string;
        paymentReceived?: boolean;
      }) => ordersService.updateStatus(orderId, status, internalNotes, paymentReceived),
      onSuccess,
    }),
    cancelOrder: useMutation({
      mutationFn: (orderId: EntityId) => ordersService.cancel(orderId),
      onSuccess,
    }),
    refundOrder: useMutation({
      mutationFn: (orderId: EntityId) => ordersService.refund(orderId),
      onSuccess,
    }),
    requestRefund: useMutation({
      mutationFn: ({ orderId, reason }: { orderId: EntityId; reason: string }) =>
        ordersService.requestRefund(orderId, reason),
      onSuccess,
    }),
    declineRefundRequest: useMutation({
      mutationFn: ({ orderId, note }: { orderId: EntityId; note?: string }) =>
        ordersService.declineRefundRequest(orderId, note),
      onSuccess,
    }),
    exportOrders: useMutation({
      mutationFn: (request: OrderListRequest) => ordersService.exportCsv(request),
    }),
  };
}
