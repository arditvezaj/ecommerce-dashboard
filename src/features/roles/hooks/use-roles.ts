"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { rolesService, type UpsertRoleInput } from "@/services/roles-service";
import type { EntityId } from "@/types/domain";

export function useRoles() {
  return useQuery({
    queryKey: queryKeys.roles.all(),
    queryFn: rolesService.list,
    staleTime: 1000 * 60 * 5,
  });
}

export function useRoleMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.roles.all() });

  return {
    createRole: useMutation({
      mutationFn: (input: UpsertRoleInput) => rolesService.create(input),
      onSuccess: invalidate,
    }),
    updateRole: useMutation({
      mutationFn: ({ roleId, input }: { roleId: EntityId; input: UpsertRoleInput }) =>
        rolesService.update(roleId, input),
      onSuccess: invalidate,
    }),
    deleteRole: useMutation({
      mutationFn: (roleId: EntityId) => rolesService.delete(roleId),
      onSuccess: invalidate,
    }),
  };
}
