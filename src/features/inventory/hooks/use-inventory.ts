"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  inventoryService,
  type InventoryListRequest,
  type StockAdjustmentInput,
} from "@/services/inventory-service";

export function useInventory(request: InventoryListRequest) {
  return useQuery({
    queryKey: queryKeys.inventory.list(request, request.warehouseId),
    queryFn: () => inventoryService.list(request),
  });
}

export function useWarehouses() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: inventoryService.listWarehouses,
    staleTime: 1000 * 60 * 10,
  });
}

export function useStockMovements(productId?: string) {
  return useQuery({
    queryKey: queryKeys.inventory.movements(productId),
    queryFn: () => inventoryService.listMovements(productId),
  });
}

export function useInventoryMutations() {
  const queryClient = useQueryClient();

  return {
    adjustStock: useMutation({
      mutationFn: (input: StockAdjustmentInput) => inventoryService.adjustStock(input),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.inventory.movements() });
        queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      },
    }),
    exportInventory: useMutation({
      mutationFn: (request: InventoryListRequest) => inventoryService.exportCsv(request),
    }),
  };
}
