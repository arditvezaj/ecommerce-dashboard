"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { dashboardService, type DashboardRange } from "@/services/dashboard-service";
import { useAuthStore } from "@/stores/auth-store";

export function useDashboardMetrics(range: DashboardRange) {
  const user = useAuthStore((state) => state.user);

  return useQuery({
    queryKey: queryKeys.dashboard.metrics(range, user?.roleId),
    queryFn: () => dashboardService.metrics(range, user?.id ?? ""),
    enabled: Boolean(user),
  });
}
