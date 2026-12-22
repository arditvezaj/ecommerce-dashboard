"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  giftCardsService,
  type CreateGiftCardInput,
  type GiftCardListRequest,
  type UpdateGiftCardInput,
} from "@/services/gift-cards-service";
import type { EntityId } from "@/types/domain";

export function useGiftCards(request: GiftCardListRequest) {
  return useQuery({
    queryKey: queryKeys.giftCards.list(request),
    queryFn: () => giftCardsService.list(request),
  });
}

export function useGiftCard(id: EntityId) {
  return useQuery({
    queryKey: queryKeys.giftCards.detail(id),
    queryFn: () => giftCardsService.detail(id),
  });
}

export function useGiftCardMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.giftCards.all() });

  return {
    create: useMutation({
      mutationFn: (input: CreateGiftCardInput) => giftCardsService.create(input),
      // The code must not stay in the mutation cache.
      gcTime: 0,
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: EntityId; input: UpdateGiftCardInput }) => giftCardsService.update(id, input),
      onSuccess: invalidate,
    }),
  };
}
