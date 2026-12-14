"use client";

import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Banknote,
  DollarSign,
  Euro,
  PackageSearch,
  Radio,
  ShoppingCart,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { RouteGuard } from "@/components/shared/route-guard";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DonutGauge,
  HorizontalBars,
  RevenueAreaChart,
} from "@/components/shared/charts";
import { MetricChip, VisualRow } from "@/components/shared/section-panel";
import { useI18n } from "@/i18n/i18n-provider";
import { useAppSettings, useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { DashboardRange } from "@/services/dashboard-service";
import type { AppSettings } from "@/types/domain";
import { useDashboardMetrics } from "@/features/dashboard/components/use-dashboard-metrics";

const currencyIcons: Record<AppSettings["defaultCurrency"], LucideIcon> = {
  USD: DollarSign,
  EUR: Euro,
  HUF: Banknote,
};

const ranges: Array<{ label: string; value: DashboardRange }> = [
  { label: "7D", value: "7d" },
  { label: "30D", value: "30d" },
  { label: "90D", value: "90d" },
];

function DashboardHeader({
  range,
  onRangeChange,
}: {
  range: DashboardRange;
  onRangeChange: (range: DashboardRange) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="border-b border-border/70 px-4 py-5 sm:px-6">
      <div className="surface-panel overflow-hidden rounded-lg">
        <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 items-center gap-2 rounded-md border border-primary/20 bg-primary/10 px-2.5 text-xs font-semibold text-primary">
                <Radio className="h-3.5 w-3.5" />
                {t("Live operations")}
              </span>
              <span className="inline-flex h-7 items-center rounded-md border border-border bg-card/80 px-2.5 text-xs font-medium text-muted-foreground">
                {t("Synced just now")}
              </span>
            </div>
            <div className="flex items-start gap-4">
              <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[0_14px_28px_color-mix(in_srgb,var(--primary)_24%,transparent)] sm:flex">
                <Sparkles className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-3xl">
                  {t("Dashboard Overview")}
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
                  {t("A clear command center for revenue, orders, stock pressure, and team activity.")}
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border/70 bg-muted/35 p-2 shadow-sm">
            <div className="mb-2 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              {t("Date range")}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {ranges.map((item) => (
                <Button
                  key={item.value}
                  type="button"
                  variant={range === item.value ? "default" : "ghost"}
                  size="sm"
                  className={
                    range === item.value
                      ? "shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }
                  onClick={() => onRangeChange(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricTile({
  label,
  value,
  icon: Icon,
  detail,
  accent,
  tone = "neutral",
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  detail: string;
  accent: string;
  tone?: "neutral" | "warning";
}) {
  const { t } = useI18n();

  return (
    <div className="surface-panel overflow-hidden rounded-lg p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">
          {t(label)}
        </span>
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: accent }}
        >
          <Icon
            className={
              tone === "warning"
                ? "h-4 w-4 text-amber-900"
                : "h-4 w-4 text-white"
            }
          />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs font-medium text-muted-foreground">{t(detail)}</p>
    </div>
  );
}

export function DashboardOverview() {
  const [range, setRange] = useState<DashboardRange>("30d");
  const metricsQuery = useDashboardMetrics(range);
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();
  const { defaultCurrency } = useAppSettings();

  return (
    <RouteGuard module="dashboard" action="view">
      <DashboardHeader range={range} onRangeChange={setRange} />
      <div className="space-y-6 p-4 sm:p-6">
        {metricsQuery.isError ? (
          <ErrorState error={metricsQuery.error} />
        ) : null}
        {metricsQuery.isLoading || !metricsQuery.data ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-32" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <MetricTile
                label="Total revenue"
                value={formatCurrency(metricsQuery.data.totalRevenue)}
                icon={currencyIcons[defaultCurrency]}
                detail="+12.8% vs previous range"
                accent="var(--chart-1)"
              />
              <MetricTile
                label="Total orders"
                value={formatNumber(metricsQuery.data.totalOrders)}
                icon={ShoppingCart}
                detail="3 channels synchronized"
                accent="var(--chart-2)"
              />
              <MetricTile
                label="Customers"
                value={formatNumber(metricsQuery.data.totalCustomers)}
                icon={Users}
                detail="Healthy returning mix"
                accent="var(--chart-5)"
              />
              <MetricTile
                label="Low stock products"
                value={formatNumber(metricsQuery.data.lowStockProducts)}
                icon={PackageSearch}
                detail="Needs replenishment"
                accent="var(--chart-3)"
                tone="warning"
              />
              <MetricTile
                label="Pending orders"
                value={formatNumber(metricsQuery.data.pendingOrders)}
                icon={Clock}
                detail="Awaiting action"
                accent="var(--chart-4)"
                tone="warning"
              />
            </div>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
              <section className="surface-panel rounded-lg p-3">
                <div className="mb-3 flex justify-end">
                  <Badge tone="info">{range}</Badge>
                </div>
                <RevenueAreaChart data={metricsQuery.data.salesByDay} />
              </section>
              <section className="surface-panel rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h2 className="font-semibold">{t("Role-specific focus")}</h2>
                </div>
                <div className="mt-4 space-y-3">
                  {metricsQuery.data.roleWidgets.map((widget) => (
                    <MetricChip
                      key={widget.title}
                      label={widget.title}
                      value={widget.value}
                      tone={
                        widget.title.toLowerCase().includes("stock")
                          ? "amber"
                          : "indigo"
                      }
                    />
                  ))}
                </div>
                <div className="mt-4 space-y-3">
                  <DonutGauge
                    value={metricsQuery.data.pendingOrders}
                    total={Math.max(metricsQuery.data.totalOrders, 1)}
                    label="Pending load"
                    caption="Orders still waiting"
                    color="var(--chart-3)"
                  />
                  <DonutGauge
                    value={metricsQuery.data.lowStockProducts}
                    total={Math.max(
                      metricsQuery.data.bestSellingProducts.length +
                        metricsQuery.data.lowStockProducts,
                      1,
                    )}
                    label="Stock risk"
                    caption="Items below threshold"
                    color="var(--chart-4)"
                  />
                </div>
              </section>
            </div>
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="surface-panel rounded-lg p-4">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="font-semibold">{t("Best-selling products")}</h2>
                  <ArrowUpRight className="h-4 w-4 text-primary" />
                </div>
                <HorizontalBars
                  items={metricsQuery.data.bestSellingProducts.map(
                    (product) => ({
                      label: product.name,
                      value: product.revenue,
                      caption: `${product.units} ${t("units")} / ${formatCurrency(product.revenue)}`,
                    }),
                  )}
                />
              </section>
              <section className="surface-panel rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <h2 className="font-semibold">{t("Recent activity")}</h2>
                </div>
                <div className="mt-4 grid gap-3">
                  {metricsQuery.data.recentActivity.map((activity) => (
                    <VisualRow
                      key={activity.id}
                      icon={Activity}
                      tone="teal"
                      title={activity.actor}
                      description={`${activity.action} ${activity.target} ${t("at")} ${formatDateTime(activity.createdAt)}`}
                      meta={<Badge>{activity.module}</Badge>}
                    />
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </RouteGuard>
  );
}
