"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { ordersService, type OrderListRequest } from "@/services/orders-service";
import { settingsService, type PaymentMethodSortField, type PlatformListRequest } from "@/services/settings-service";
import { usersService } from "@/services/users-service";
import type { EntityId, OrderStatus } from "@/types/domain";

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

export function useOrderMutations() {
  const queryClient = useQueryClient();
  const invalidateOrder = (order?: { id: EntityId }) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.lists() });
    if (order?.id) {
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.detail(order.id) });
    }
  };

  return {
    updateStatus: useMutation({
      mutationFn: ({
        orderId,
        status,
        internalNotes,
      }: {
        orderId: EntityId;
        status: OrderStatus;
        internalNotes?: string;
      }) => ordersService.updateStatus(orderId, status, internalNotes),
      onSuccess: invalidateOrder,
    }),
    cancelOrder: useMutation({
      mutationFn: (orderId: EntityId) => ordersService.cancel(orderId),
      onSuccess: invalidateOrder,
    }),
    refundOrder: useMutation({
      mutationFn: (orderId: EntityId) => ordersService.refund(orderId),
      onSuccess: invalidateOrder,
    }),
    requestRefund: useMutation({
      mutationFn: ({ orderId, reason }: { orderId: EntityId; reason: string }) =>
        ordersService.requestRefund(orderId, reason),
      onSuccess: invalidateOrder,
    }),
    declineRefundRequest: useMutation({
      mutationFn: ({ orderId, note }: { orderId: EntityId; note?: string }) =>
        ordersService.declineRefundRequest(orderId, note),
      onSuccess: invalidateOrder,
    }),
    downloadInvoice: useMutation({
      mutationFn: (orderId: EntityId) => ordersService.downloadInvoice(orderId),
    }),
    exportOrders: useMutation({
      mutationFn: (request: OrderListRequest) => ordersService.exportCsv(request),
    }),
  };
}
