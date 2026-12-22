"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { supportService, type SupportListRequest, type UpdateTicketInput } from "@/services/support-service";
import type { EntityId, SupportTicketDetail } from "@/types/domain";

export function useSupportTickets(request: SupportListRequest) {
  return useQuery({
    queryKey: queryKeys.support.list(request),
    queryFn: () => supportService.list(request),
  });
}

export function useSupportTicket(id: EntityId) {
  return useQuery({
    queryKey: queryKeys.support.detail(id),
    queryFn: () => supportService.detail(id),
    // Customers can write while the conversation is open.
    refetchInterval: 30_000,
  });
}

export function useSupportMutations() {
  const queryClient = useQueryClient();
  const onSuccess = (ticket: SupportTicketDetail) => {
    queryClient.setQueryData(queryKeys.support.detail(ticket.id), ticket);
    return queryClient.invalidateQueries({ queryKey: queryKeys.support.lists() });
  };

  return {
    reply: useMutation({
      mutationFn: ({ id, message }: { id: EntityId; message: string }) => supportService.reply(id, message),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: EntityId; input: UpdateTicketInput }) => supportService.update(id, input),
      onSuccess,
    }),
  };
}
