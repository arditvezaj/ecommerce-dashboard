"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { ordersService, type OrderListRequest } from "@/services/orders-service";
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
    exportOrders: useMutation({
      mutationFn: (request: OrderListRequest) => ordersService.exportCsv(request),
    }),
  };
}
