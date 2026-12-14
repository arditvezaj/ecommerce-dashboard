"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  usersService,
  type UpdateProfileInput,
  type UpsertUserInput,
  type UserListRequest,
} from "@/services/users-service";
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
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });

  return {
    createUser: useMutation({
      mutationFn: (input: UpsertUserInput) => usersService.create(input),
      onSuccess: invalidate,
    }),
    updateUser: useMutation({
      mutationFn: ({ userId, input }: { userId: EntityId; input: UpsertUserInput }) =>
        usersService.update(userId, input),
      onSuccess: invalidate,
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
    updateOverrides: useMutation({
      mutationFn: ({
        userId,
        customPermissions,
      }: {
        userId: EntityId;
        customPermissions: readonly PermissionOverride[];
      }) => usersService.updateOverrides(userId, customPermissions),
      onSuccess: invalidate,
    }),
  };
}
