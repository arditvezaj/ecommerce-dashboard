"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  usersService,
  type UpdateProfileInput,
  type UpsertUserInput,
  type UserListRequest,
} from "@/services/users-service";
import { useRefreshCurrentUser } from "@/features/auth/hooks/use-refresh-current-user";
import { useAuthStore } from "@/stores/auth-store";
import type { AccountStatus, EntityId } from "@/types/domain";
import type { PermissionOverride } from "@/types/permissions";

export function useUsers(request: UserListRequest) {
  return useQuery({
    queryKey: queryKeys.users.list(request),
    queryFn: () => usersService.list(request),
  });
}

export function useUserMutations() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const refreshCurrentUser = useRefreshCurrentUser();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
  // Someone changing their own role or overrides sees the result at once.
  const invalidateAccess = (user: { id: EntityId }) => {
    if (user.id === useAuthStore.getState().user?.id) {
      refreshCurrentUser();
    }
    return invalidate();
  };

  return {
    createUser: useMutation({
      mutationFn: (input: UpsertUserInput) => usersService.create(input),
      onSuccess: invalidate,
    }),
    updateUser: useMutation({
      mutationFn: ({ userId, input }: { userId: EntityId; input: UpsertUserInput }) =>
        usersService.update(userId, input),
      onSuccess: invalidateAccess,
    }),
    updateProfile: useMutation({
      mutationFn: ({ userId, input }: { userId: EntityId; input: UpdateProfileInput }) =>
        usersService.updateProfile(userId, input),
      onSuccess: (user) => {
        setUser(user);
        invalidate();
      },
    }),
    setAccountStatus: useMutation({
      mutationFn: ({ userId, accountStatus }: { userId: EntityId; accountStatus: AccountStatus }) =>
        usersService.setAccountStatus(userId, accountStatus),
      onSuccess: invalidate,
    }),
    resetTwoFactor: useMutation({
      mutationFn: (userId: EntityId) => usersService.resetTwoFactor(userId),
      onSuccess: invalidate,
    }),
    updateOverrides: useMutation({
      mutationFn: ({
        userId,
        customPermissions,
      }: {
        userId: EntityId;
        customPermissions: readonly PermissionOverride[];
      }) => usersService.updateOverrides(userId, customPermissions),
      onSuccess: invalidateAccess,
    }),
  };
}
