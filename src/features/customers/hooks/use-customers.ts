"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  customersService,
  type CustomerListRequest,
  type UpdateCustomerInput,
} from "@/services/customers-service";
import type { AccountStatus, EntityId } from "@/types/domain";

export function useCustomers(request: CustomerListRequest) {
  return useQuery({
    queryKey: queryKeys.customers.list(request),
    queryFn: () => customersService.list(request),
  });
}

export function useCustomerDetail(customerId?: EntityId) {
  return useQuery({
    queryKey: queryKeys.customers.detail(customerId ?? ""),
    queryFn: () => customersService.detail(customerId as EntityId),
    enabled: Boolean(customerId),
  });
}

export function useCustomerPoints(customerId: EntityId) {
  return useQuery({
    queryKey: queryKeys.customers.points(customerId),
    queryFn: () => customersService.points(customerId),
  });
}

export function useCustomerMutations() {
  const queryClient = useQueryClient();
  // Refreshes both the list and any open customer detail.
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.customers.all() });

  return {
    updateCustomer: useMutation({
      mutationFn: ({ customerId, input }: { customerId: EntityId; input: UpdateCustomerInput }) =>
        customersService.update(customerId, input),
      onSuccess: invalidate,
    }),
    setAccountStatus: useMutation({
      mutationFn: ({ customerId, accountStatus }: { customerId: EntityId; accountStatus: AccountStatus }) =>
        customersService.setAccountStatus(customerId, accountStatus),
      onSuccess: invalidate,
    }),
    adjustPoints: useMutation({
      mutationFn: ({ customerId, points, note }: { customerId: EntityId; points: number; note: string }) =>
        customersService.adjustPoints(customerId, { points, note }),
      onSuccess: invalidate,
    }),
    exportCustomers: useMutation({
      mutationFn: (request: CustomerListRequest) => customersService.exportCsv(request),
    }),
  };
}
