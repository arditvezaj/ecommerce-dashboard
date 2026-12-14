"use client";

import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { ToastViewport } from "@/components/shared/toast-viewport";
import { I18nProvider } from "@/i18n/i18n-provider";
import { getErrorMessage, getErrorRequestId, isApiError } from "@/lib/errors";
import { authService } from "@/services/auth-service";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";
import { useUiStore } from "@/stores/ui-store";

function ThemeSynchronizer() {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const resolvedTheme = theme === "system" ? (mediaQuery.matches ? "dark" : "light") : theme;
      document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  return null;
}

function AuthSynchronizer() {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const syncedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasHydrated || !accessToken || syncedTokenRef.current === accessToken) {
      return;
    }

    syncedTokenRef.current = accessToken;
    void authService
      .me()
      .then(setUser)
      .catch((error) => {
        if (isApiError(error) && error.response.code === "UNAUTHORIZED") {
          logout();
        }
      });
  }, [accessToken, hasHydrated, logout, setUser]);

  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        mutationCache: new MutationCache({
          onError: (error) => {
            const requestId = getErrorRequestId(error);
            useToastStore.getState().pushToast({
              tone: "error",
              title: "Action failed",
              description: requestId
                ? `${getErrorMessage(error)} Request ID: ${requestId}`
                : getErrorMessage(error),
            });
          },
        }),
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            staleTime: 1000 * 30,
          },
        },
      }),
  );

  const content = useMemo(() => children, [children]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <ThemeSynchronizer />
        <AuthSynchronizer />
        {content}
        <ToastViewport />
      </I18nProvider>
    </QueryClientProvider>
  );
}
