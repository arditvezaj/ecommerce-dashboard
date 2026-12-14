"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  productsService,
  type ProductListRequest,
  type UpsertProductInput,
} from "@/services/products-service";
import type { EntityId, ProductStatus } from "@/types/domain";

export function useProducts(request: ProductListRequest) {
  return useQuery({
    queryKey: queryKeys.products.list(request),
    queryFn: () => productsService.list(request),
  });
}

export function useAllProducts() {
  return useQuery({
    queryKey: ["products", "all"],
    queryFn: productsService.listAll,
  });
}

export function useProductMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });

  return {
    createProduct: useMutation({
      mutationFn: (input: UpsertProductInput) => productsService.create(input),
      onSuccess: invalidate,
    }),
    updateProduct: useMutation({
      mutationFn: ({ productId, input }: { productId: EntityId; input: UpsertProductInput }) =>
        productsService.update(productId, input),
      onSuccess: invalidate,
    }),
    deleteProduct: useMutation({
      mutationFn: (productId: EntityId) => productsService.delete(productId),
      onSuccess: invalidate,
    }),
    bulkDeleteProducts: useMutation({
      mutationFn: (productIds: readonly EntityId[]) => productsService.bulkDelete(productIds),
      onSuccess: invalidate,
    }),
    bulkUpdateProductStatus: useMutation({
      mutationFn: ({ productIds, status }: { productIds: readonly EntityId[]; status: ProductStatus }) =>
        productsService.bulkUpdateStatus(productIds, status),
      onMutate: async ({ productIds, status }) => {
        await queryClient.cancelQueries({ queryKey: queryKeys.products.lists() });
        const previous = queryClient.getQueriesData({ queryKey: queryKeys.products.lists() });
        queryClient.setQueriesData({ queryKey: queryKeys.products.lists() }, (oldData: unknown) => {
          if (!oldData || typeof oldData !== "object" || !("data" in oldData)) {
            return oldData;
          }

          const page = oldData as { data: Array<{ id: string; status: ProductStatus }> };
          return {
            ...page,
            data: page.data.map((product) =>
              productIds.includes(product.id) ? { ...product, status } : product,
            ),
          };
        });
        return { previous };
      },
      onError: (_error, _variables, context) => {
        context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
      },
      onSettled: invalidate,
    }),
    exportProducts: useMutation({
      mutationFn: (request: ProductListRequest) => productsService.exportCsv(request),
    }),
  };
}
