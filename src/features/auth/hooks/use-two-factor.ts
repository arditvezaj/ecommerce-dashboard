"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRefreshCurrentUser } from "@/features/auth/hooks/use-refresh-current-user";
import { queryKeys } from "@/lib/query-keys";
import { authService } from "@/services/auth-service";
import { useAuthStore } from "@/stores/auth-store";

export function useTwoFactorStatus() {
  const userId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: queryKeys.auth.twoFactor(userId),
    queryFn: authService.twoFactorStatus,
    enabled: Boolean(userId),
  });
}

export function useTwoFactorMutations() {
  const queryClient = useQueryClient();
  const refreshCurrentUser = useRefreshCurrentUser();
  const invalidate = () => {
    refreshCurrentUser();
    return queryClient.invalidateQueries({ queryKey: queryKeys.auth.twoFactor(useAuthStore.getState().user?.id) });
  };

  return {
    setup: useMutation({ mutationFn: authService.twoFactorSetup, gcTime: 0 }),
    enable: useMutation({ mutationFn: authService.twoFactorEnable, onSuccess: invalidate, gcTime: 0 }),
    disable: useMutation({ mutationFn: authService.twoFactorDisable, onSuccess: invalidate }),
  };
}
