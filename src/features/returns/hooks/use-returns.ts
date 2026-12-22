"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRefreshOrders } from "@/features/orders/hooks/use-orders";
import { queryKeys } from "@/lib/query-keys";
import { returnsService, type ReturnListRequest } from "@/services/returns-service";
import type { EntityId, ReturnRequest } from "@/types/domain";

export function useReturns(request: ReturnListRequest) {
  return useQuery({
    queryKey: queryKeys.returns.list(request),
    queryFn: () => returnsService.list(request),
  });
}

export function useReturnDetail(returnId: EntityId) {
  return useQuery({
    queryKey: queryKeys.returns.detail(returnId),
    queryFn: () => returnsService.detail(returnId),
  });
}

export function useReturnMutations() {
  const queryClient = useQueryClient();
  const refreshOrders = useRefreshOrders();
  const onSuccess = (row: ReturnRequest) => {
    queryClient.setQueryData(queryKeys.returns.detail(row.id), row);
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.details() });
    // Also the return lists, stock and customer points.
    refreshOrders();
  };

  return {
    approve: useMutation({
      mutationFn: ({ returnId, note }: { returnId: EntityId; note?: string }) =>
        returnsService.approve(returnId, note),
      onSuccess,
    }),
    reject: useMutation({
      mutationFn: ({ returnId, note }: { returnId: EntityId; note?: string }) => returnsService.reject(returnId, note),
      onSuccess,
    }),
    receive: useMutation({
      mutationFn: ({ returnId, restock }: { returnId: EntityId; restock: boolean }) =>
        returnsService.receive(returnId, restock),
      onSuccess,
    }),
    refund: useMutation({
      mutationFn: ({
        returnId,
        input,
      }: {
        returnId: EntityId;
        input: { amount?: number; includeShipping?: boolean };
      }) => returnsService.refund(returnId, input),
      onSuccess,
    }),
  };
}
