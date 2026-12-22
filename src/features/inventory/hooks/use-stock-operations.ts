"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  stockService,
  type CreateTransferInput,
  type PurchaseOrderListRequest,
  type ReceivePurchaseOrderInput,
  type StockCount,
  type SupplierListRequest,
  type UpsertPurchaseOrderInput,
  type UpsertSupplierInput,
} from "@/services/stock-service";
import type { PageRequest } from "@/types/api";
import type { EntityId } from "@/types/domain";

/** Stock changed: refresh levels, movements, products and reports. */
function useRefreshStock() {
  const queryClient = useQueryClient();

  return () => {
    for (const queryKey of [
      queryKeys.inventory.lists(),
      queryKeys.inventory.movements(),
      queryKeys.products.all(),
      queryKeys.dashboard.all(),
    ]) {
      queryClient.invalidateQueries({ queryKey });
    }
  };
}

export function useSuppliers(request: SupplierListRequest) {
  return useQuery({
    queryKey: queryKeys.stock.suppliers(request),
    queryFn: () => stockService.listSuppliers(request),
  });
}

export function useSupplierMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.stock.all() });

  return {
    create: useMutation({
      mutationFn: (input: UpsertSupplierInput) => stockService.createSupplier(input),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: EntityId; input: UpsertSupplierInput }) =>
        stockService.updateSupplier(id, input),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: (id: EntityId) => stockService.deleteSupplier(id), onSuccess: invalidate }),
  };
}

export function usePurchaseOrders(request: PurchaseOrderListRequest) {
  return useQuery({
    queryKey: queryKeys.stock.purchaseOrders(request),
    queryFn: () => stockService.listPurchaseOrders(request),
  });
}

export function usePurchaseOrder(id: EntityId) {
  return useQuery({
    queryKey: queryKeys.stock.purchaseOrder(id),
    queryFn: () => stockService.purchaseOrder(id),
  });
}

export function usePurchaseOrderMutations() {
  const queryClient = useQueryClient();
  const refreshStock = useRefreshStock();
  const onSuccess = () => {
    refreshStock();
    return queryClient.invalidateQueries({ queryKey: queryKeys.stock.all() });
  };

  return {
    create: useMutation({
      mutationFn: (input: UpsertPurchaseOrderInput) => stockService.createPurchaseOrder(input),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: EntityId; input: UpsertPurchaseOrderInput }) =>
        stockService.updatePurchaseOrder(id, input),
      onSuccess,
    }),
    order: useMutation({ mutationFn: (id: EntityId) => stockService.orderPurchaseOrder(id), onSuccess }),
    receive: useMutation({
      mutationFn: ({ id, input }: { id: EntityId; input: ReceivePurchaseOrderInput }) =>
        stockService.receivePurchaseOrder(id, input),
      onSuccess,
    }),
    cancel: useMutation({ mutationFn: (id: EntityId) => stockService.cancelPurchaseOrder(id), onSuccess }),
  };
}

export function useStockTransfers(request: PageRequest) {
  return useQuery({
    queryKey: queryKeys.stock.transfers(request),
    queryFn: () => stockService.listTransfers(request),
  });
}

export function useCreateTransfer() {
  const queryClient = useQueryClient();
  const refreshStock = useRefreshStock();

  return useMutation({
    mutationFn: (input: CreateTransferInput) => stockService.createTransfer(input),
    onSuccess: () => {
      refreshStock();
      return queryClient.invalidateQueries({ queryKey: queryKeys.stock.all() });
    },
  });
}

export function useStocktakes(request: PageRequest) {
  return useQuery({
    queryKey: queryKeys.stock.stocktakes(request),
    queryFn: () => stockService.listStocktakes(request),
  });
}

export function useStocktake(id: EntityId) {
  return useQuery({
    queryKey: queryKeys.stock.stocktake(id),
    queryFn: () => stockService.stocktake(id),
  });
}

export function useStocktakeMutations() {
  const queryClient = useQueryClient();
  const refreshStock = useRefreshStock();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.stock.all() });

  return {
    create: useMutation({
      mutationFn: (input: { warehouseId: EntityId; note?: string }) => stockService.createStocktake(input),
      onSuccess: invalidate,
    }),
    saveCounts: useMutation({
      mutationFn: ({ id, counts }: { id: EntityId; counts: readonly StockCount[] }) =>
        stockService.saveCounts(id, counts),
      onSettled: invalidate,
    }),
    complete: useMutation({
      mutationFn: (id: EntityId) => stockService.completeStocktake(id),
      onSuccess: () => {
        refreshStock();
        return invalidate();
      },
    }),
    cancel: useMutation({ mutationFn: (id: EntityId) => stockService.cancelStocktake(id), onSuccess: invalidate }),
  };
}
