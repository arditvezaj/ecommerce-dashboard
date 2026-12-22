"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { queryKeys } from "@/lib/query-keys";
import {
  catalogService,
  type UpsertBrandInput,
  type UpsertCategoryInput,
} from "@/services/catalog-service";
import type { EntityId } from "@/types/domain";

export function useCategories() {
  const canView = useCan("categories", "view");
  return useQuery({
    queryKey: queryKeys.categories.all(),
    queryFn: catalogService.listCategories,
    enabled: canView,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: queryKeys.brands.all(),
    queryFn: catalogService.listBrands,
  });
}

export function useCatalogMutations() {
  const queryClient = useQueryClient();

  return {
    createCategory: useMutation({
      mutationFn: (input: UpsertCategoryInput) => catalogService.createCategory(input),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories.all() }),
    }),
    updateCategory: useMutation({
      mutationFn: ({ categoryId, input }: { categoryId: EntityId; input: UpsertCategoryInput }) =>
        catalogService.updateCategory(categoryId, input),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories.all() }),
    }),
    deleteCategory: useMutation({
      mutationFn: (categoryId: EntityId) => catalogService.deleteCategory(categoryId),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories.all() }),
    }),
    createBrand: useMutation({
      mutationFn: (input: UpsertBrandInput) => catalogService.createBrand(input),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.brands.all() }),
    }),
    updateBrand: useMutation({
      mutationFn: ({ brandId, input }: { brandId: EntityId; input: UpsertBrandInput }) =>
        catalogService.updateBrand(brandId, input),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.brands.all() }),
    }),
    deleteBrand: useMutation({
      mutationFn: (brandId: EntityId) => catalogService.deleteBrand(brandId),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.brands.all() }),
    }),
  };
}
