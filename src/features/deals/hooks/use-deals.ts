"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  dealsService,
  type DealListRequest,
  type UpsertDealInput,
} from "@/services/deals-service";
import type { EntityId } from "@/types/domain";

export function useDeals(request: DealListRequest) {
  return useQuery({
    queryKey: queryKeys.deals.list(request),
    queryFn: () => dealsService.list(request),
  });
}

export function useDealMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.deals.lists() });
    queryClient.invalidateQueries({ queryKey: queryKeys.settings.overview() });
  };

  return {
    createDeal: useMutation({
      mutationFn: (input: UpsertDealInput) => dealsService.create(input),
      onSuccess: invalidate,
    }),
    updateDeal: useMutation({
      mutationFn: ({ dealId, input }: { dealId: EntityId; input: UpsertDealInput }) =>
        dealsService.update(dealId, input),
      onSuccess: invalidate,
    }),
    deleteDeal: useMutation({
      mutationFn: (dealId: EntityId) => dealsService.delete(dealId),
      onSuccess: invalidate,
    }),
    bulkDeleteDeals: useMutation({
      mutationFn: (dealIds: readonly EntityId[]) => dealsService.bulkDelete(dealIds),
      onSuccess: invalidate,
    }),
    bulkSetDealActive: useMutation({
      mutationFn: ({ dealIds, active }: { dealIds: readonly EntityId[]; active: boolean }) =>
        dealsService.bulkSetActive(dealIds, active),
      onSuccess: invalidate,
    }),
    exportDeals: useMutation({
      mutationFn: (request: DealListRequest) => dealsService.exportCsv(request),
    }),
  };
}
