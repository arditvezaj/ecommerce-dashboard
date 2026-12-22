"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { rolesService, type UpsertRoleInput } from "@/services/roles-service";
import { useRefreshCurrentUser } from "@/features/auth/hooks/use-refresh-current-user";
import type { EntityId } from "@/types/domain";

/**
 * Workers and interns may not read /roles (403). That answer is cached as an
 * empty list rather than kept as an error: React Query refetches an errored
 * query on every mount, and every permission check mounts this query, which
 * flooded the API until its rate limit answered 429. With no roles,
 * resolveUserPermissions falls back to the built-in matrix for the user's role
 * name plus their per-user overrides.
 */
async function listRolesOrEmptyWhenForbidden() {
  try {
    return await rolesService.list();
  } catch (error) {
    if (isApiError(error) && error.response.code === "FORBIDDEN") {
      return [];
    }
    throw error;
  }
}

export function useRoles(enabled = true) {
  return useQuery({
    queryKey: queryKeys.roles.all(),
    queryFn: listRolesOrEmptyWhenForbidden,
    enabled,
    staleTime: 1000 * 60 * 5,
    // An answer from the API (403, 429, 500…) won't change on an immediate retry,
    // so only a network failure is retried; a failed query isn't refetched on mount.
    retry: (failureCount, error) => !isApiError(error) && failureCount < 1,
    retryOnMount: false,
  });
}

export function useRoleMutations() {
  const queryClient = useQueryClient();

  const refreshCurrentUser = useRefreshCurrentUser();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.roles.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
    refreshCurrentUser();
  };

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
