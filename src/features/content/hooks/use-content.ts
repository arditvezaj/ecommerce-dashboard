"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { contentService, type UpsertFaqInput, type UpsertPageInput } from "@/services/content-service";
import type { EntityId } from "@/types/domain";

export function useFaqs() {
  return useQuery({ queryKey: queryKeys.content.faqs(), queryFn: contentService.listFaqs });
}

export function useContentPages() {
  return useQuery({ queryKey: queryKeys.content.pages(), queryFn: contentService.listPages });
}

export function useFaqMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: queryKeys.content.faqs() });

  return {
    save: useMutation({
      mutationFn: ({ id, input }: { id?: EntityId; input: UpsertFaqInput }) =>
        id ? contentService.updateFaq(id, input) : contentService.createFaq(input),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (id: EntityId) => contentService.deleteFaq(id), onSuccess }),
  };
}

export function useContentPageMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: queryKeys.content.pages() });

  return {
    save: useMutation({
      mutationFn: ({ id, input }: { id?: EntityId; input: UpsertPageInput }) =>
        id ? contentService.updatePage(id, input) : contentService.createPage(input),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (id: EntityId) => contentService.deletePage(id), onSuccess }),
  };
}
