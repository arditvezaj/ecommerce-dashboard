import { requestJson } from "@/services/api-client";
import type { DashboardMetrics, EntityId } from "@/types/domain";

export type DashboardRange = "7d" | "30d" | "90d";

const numberOrZero = (value: unknown) => (typeof value === "number" ? value : 0);

function normalizeDashboardMetrics(metrics: Partial<DashboardMetrics>): DashboardMetrics {
  return {
    totalRevenue: numberOrZero(metrics.totalRevenue),
    totalOrders: numberOrZero(metrics.totalOrders),
    totalCustomers: numberOrZero(metrics.totalCustomers),
    lowStockProducts: numberOrZero(metrics.lowStockProducts),
    pendingOrders: numberOrZero(metrics.pendingOrders),
    salesByDay: Array.isArray(metrics.salesByDay) ? metrics.salesByDay : [],
    bestSellingProducts: Array.isArray(metrics.bestSellingProducts)
      ? metrics.bestSellingProducts
      : [],
    recentActivity: Array.isArray(metrics.recentActivity) ? metrics.recentActivity : [],
    roleWidgets: Array.isArray(metrics.roleWidgets) ? metrics.roleWidgets : [],
  };
}

export const dashboardService = {
  async metrics(range: DashboardRange, userId: EntityId): Promise<DashboardMetrics> {
    void userId;

    const metrics = await requestJson<Partial<DashboardMetrics>>({
      path: "/dashboard/metrics",
      query: { range },
    });

    return normalizeDashboardMetrics(metrics);
  },
};
