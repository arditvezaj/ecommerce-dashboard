"use client";

import { useCallback } from "react";
import { authService } from "@/services/auth-service";
import { useAuthStore } from "@/stores/auth-store";

/** Reloads the signed-in user, e.g. after their own role, overrides or two-factor changed. */
export function useRefreshCurrentUser() {
  const setUser = useAuthStore((state) => state.setUser);

  return useCallback(() => {
    // Best effort: the change itself already succeeded, and /auth/me runs again on the next load.
    void authService.me().then(setUser).catch(() => undefined);
  }, [setUser]);
}
