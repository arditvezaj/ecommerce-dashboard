"use client";

import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Clock,
  DollarSign,
  Euro,
  Inbox,
  PackageSearch,
  Receipt,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { RouteGuard } from "@/components/shared/route-guard";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  ChartLegend,
  HorizontalBars,
  RevenueAreaChart,
  Sparkline,
} from "@/components/shared/charts";
import { useI18n } from "@/i18n/i18n-provider";
import {
  useAppSettings,
  useCurrencyFormatter,
} from "@/features/settings/hooks/use-app-settings";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import type { DashboardRange } from "@/services/dashboard-service";
import type { AppSettings, DashboardMetrics } from "@/types/domain";
import { useDashboardMetrics } from "@/features/dashboard/components/use-dashboard-metrics";
import { useAuthStore } from "@/stores/auth-store";
import { MODULE_LABELS } from "@/types/permissions";

const currencyIcons: Record<AppSettings["defaultCurrency"], LucideIcon> = {
  USD: DollarSign,
  EUR: Euro,
  HUF: Banknote,
};

const ranges: Array<{ label: string; title: string; value: DashboardRange }> = [
  { label: "7D", title: "Last 7 days", value: "7d" },
  { label: "30D", title: "Last 30 days", value: "30d" },
  { label: "90D", title: "Last 90 days", value: "90d" },
];

function greetingKey(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function initials(name: string) {
  return (
    name
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("surface-panel min-w-0 rounded-2xl", className)}>
      {children}
    </section>
  );
}

function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-tight">{t(title)}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{t(description)}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

function ViewAllLink({ href }: { href: string }) {
  const { t } = useI18n();
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      {t("View all")}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

function RangeSwitcher({
  range,
  onChange,
}: {
  range: DashboardRange;
  onChange: (range: DashboardRange) => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="radiogroup"
      aria-label={t("Date range")}
      className="inline-flex rounded-xl bg-white/12 p-1 ring-1 ring-white/20 backdrop-blur"
    >
      {ranges.map((item) => {
        const selected = range === item.value;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={selected}
            title={t(item.title)}
            onClick={() => onChange(item.value)}
            className={cn(
              "h-8 rounded-lg px-3.5 text-xs font-semibold transition-colors",
              selected
                ? "bg-white text-(--hero-from) shadow-sm"
                : "text-white/80 hover:bg-white/10 hover:text-white",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  color,
  trend,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  color: string;
  trend?: readonly number[];
}) {
  const { t } = useI18n();

  return (
    <Card className="group relative overflow-hidden p-4 transition-shadow sm:p-5 hover:shadow-[0_12px_32px_-12px_color-mix(in_srgb,var(--primary)_35%,transparent)]">
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-60 blur-2xl"
        style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)` }}
        aria-hidden
      />
      <div className="relative flex min-w-0 items-center gap-2.5 sm:gap-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10"
          style={{
            backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)`,
            color,
          }}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </span>
        <span className="min-w-0 truncate text-xs font-medium text-muted-foreground sm:text-sm">{t(label)}</span>
      </div>
      <div className="relative mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold leading-none tracking-tight tabular-nums sm:text-[26px]">
            {value}
          </p>
          <p className="mt-2 truncate text-xs text-muted-foreground">{detail}</p>
        </div>
        {trend && trend.length > 1 ? (
          <Sparkline values={trend} color={color} className="hidden w-24 shrink-0 sm:block" />
        ) : null}
      </div>
    </Card>
  );
}

function AttentionRow({
  href,
  icon: Icon,
  title,
  description,
  value,
  ratio,
  warn,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  value: number;
  ratio: number;
  warn: boolean;
}) {
  const { t } = useI18n();
  const percent = Math.round(Math.min(Math.max(ratio, 0), 1) * 100);

  return (
    <Link
      href={href}
      className="group block rounded-lg px-3 py-3 transition-colors hover:bg-muted/60"
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            warn ? "bg-warning-soft text-warning" : "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate text-sm font-medium">{t(title)}</p>
            <span className="text-lg font-semibold tabular-nums">
              {formatNumber(value)}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">{t(description)}</p>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
      </div>
      <div className="mt-3 ml-12 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", warn ? "bg-[linear-gradient(90deg,var(--warning),color-mix(in_srgb,var(--warning)_55%,white))]" : "bg-primary")}
          style={{ width: `${Math.max(percent, value > 0 ? 3 : 0)}%` }}
        />
      </div>
    </Link>
  );
}

function ActivityFeed({ items }: { items: DashboardMetrics["recentActivity"] }) {
  const { t } = useI18n();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
          <Inbox className="h-4 w-4 text-muted-foreground" />
        </span>
        <p className="text-sm text-muted-foreground">{t("No recent activity")}</p>
      </div>
    );
  }

  return (
    <ol className="relative">
      {items.map((activity, index) => (
        <li key={activity.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index < items.length - 1 ? (
            <span
              className="absolute left-4 top-9 bottom-0 w-px bg-border"
              aria-hidden
            />
          ) : null}
          <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground ring-4 ring-card">
            {initials(activity.actor)}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 flex-1 truncate text-sm">
                <span className="font-medium">{activity.actor}</span>{" "}
                <span className="text-muted-foreground">{t(activity.action)}</span>{" "}
                <span className="font-medium">{activity.target}</span>
              </p>
              <Badge className="h-5 px-2 text-[11px]">
                {t(MODULE_LABELS[activity.module] ?? activity.module)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatDateTime(activity.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-33 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Skeleton className="h-90 rounded-2xl xl:col-span-2" />
        <Skeleton className="h-90 rounded-2xl" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function DashboardOverview() {
  const [range, setRange] = useState<DashboardRange>("30d");
  const metricsQuery = useDashboardMetrics(range);
  const user = useAuthStore((state) => state.user);
  const { t } = useI18n();
  const formatExactCurrency = useCurrencyFormatter();
  // Headline figures read better without cents.
  const formatCurrency = (value: number) => formatExactCurrency(Math.round(value));
  const { defaultCurrency } = useAppSettings();
  const data = metricsQuery.data;
  const rangeTitle = ranges.find((item) => item.value === range)?.title ?? "";
  const firstName = user?.name?.split(" ")[0];

  return (
    <RouteGuard module="dashboard" action="view">
      <div className="space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        <header className="hero-gradient relative overflow-hidden rounded-3xl px-6 py-7 text-white shadow-[0_20px_48px_-24px_color-mix(in_srgb,var(--hero-from)_70%,transparent)] sm:px-8 sm:py-8">
          <div className="hero-pattern pointer-events-none absolute inset-0 opacity-60 mask-[linear-gradient(90deg,transparent,black_70%)]" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" aria-hidden />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-white/90 ring-1 ring-white/15">
                <span className="h-1.5 w-1.5 rounded-full bg-sidebar-primary" />
                {t(greetingKey())}
                {firstName ? `, ${firstName}` : ""}
              </p>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t("Overview")}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-white/75">
                {t("Here's what's happening in your store.")}
              </p>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-4 lg:justify-end">
              {data ? (
                <div className="lg:text-right">
                  <p className="text-xs font-medium uppercase tracking-wider text-white/70">
                    {t("Total revenue")} · {t(rangeTitle)}
                  </p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                    {formatCurrency(data.totalRevenue)}
                  </p>
                </div>
              ) : null}
              <RangeSwitcher range={range} onChange={setRange} />
            </div>
          </div>
        </header>

        {metricsQuery.isError ? <ErrorState error={metricsQuery.error} /> : null}

        {metricsQuery.isLoading || !data ? (
          metricsQuery.isError ? null : <DashboardSkeleton />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <KpiCard
                label="Total revenue"
                value={formatCurrency(data.totalRevenue)}
                detail={t(rangeTitle)}
                icon={currencyIcons[defaultCurrency] ?? DollarSign}
                color="var(--green-1)"
                trend={data.salesByDay.map((point) => point.revenue)}
              />
              <KpiCard
                label="Total orders"
                value={formatNumber(data.totalOrders)}
                detail={`${formatNumber(data.pendingOrders)} ${t("pending")}`}
                icon={ShoppingCart}
                color="var(--green-2)"
                trend={data.salesByDay.map((point) => point.orders)}
              />
              <KpiCard
                label="Average order value"
                value={formatCurrency(
                  data.totalOrders > 0 ? data.totalRevenue / data.totalOrders : 0,
                )}
                detail={t("Per order in this range")}
                icon={Receipt}
                color="var(--green-4)"
                trend={data.salesByDay.map((point) =>
                  point.orders > 0 ? point.revenue / point.orders : 0,
                )}
              />
              <KpiCard
                label="Customers"
                value={formatNumber(data.totalCustomers)}
                detail={t("Registered customers")}
                icon={Users}
                color="var(--green-5)"
              />
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <Card className="xl:col-span-2">
                <CardHeader
                  title="Sales and order trend"
                  description="Revenue and order volume by day"
                  action={<ChartLegend />}
                />
                <div className="px-3 pb-4 pt-4 sm:px-5">
                  <RevenueAreaChart data={data.salesByDay} />
                </div>
              </Card>

              <Card className="flex flex-col">
                <CardHeader title="Needs attention" />
                <div className="space-y-1 px-2 pt-3">
                  <AttentionRow
                    href="/orders"
                    icon={Clock}
                    title="Pending orders"
                    description="Orders waiting to be processed"
                    value={data.pendingOrders}
                    ratio={data.pendingOrders / Math.max(data.totalOrders, 1)}
                    warn={data.pendingOrders > 0}
                  />
                  <AttentionRow
                    href="/inventory"
                    icon={PackageSearch}
                    title="Low stock products"
                    description="Products below stock threshold"
                    value={data.lowStockProducts}
                    ratio={
                      data.lowStockProducts /
                      Math.max(
                        data.bestSellingProducts.length + data.lowStockProducts,
                        1,
                      )
                    }
                    warn={data.lowStockProducts > 0}
                  />
                </div>
                {data.roleWidgets.length > 0 ? (
                  <div className="mt-auto border-t border-border px-5 py-4">
                    <p className="mb-3 text-xs font-medium text-muted-foreground">
                      {t("Your focus")}
                    </p>
                    <dl className="space-y-2.5">
                      {data.roleWidgets.map((widget) => (
                        <div
                          key={widget.title}
                          className="flex items-baseline justify-between gap-3 text-sm"
                          title={widget.description}
                        >
                          <dt className="truncate text-muted-foreground">
                            {t(widget.title)}
                          </dt>
                          <dd className="shrink-0 font-medium tabular-nums">
                            {widget.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : (
                  <div className="pb-3" />
                )}
              </Card>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <CardHeader
                  title="Best-selling products"
                  action={<ViewAllLink href="/products" />}
                />
                <div className="px-5 pb-5 pt-5">
                  {data.bestSellingProducts.length > 0 ? (
                    <HorizontalBars
                      items={data.bestSellingProducts.map((product) => ({
                        label: product.name,
                        value: product.revenue,
                        caption: `${formatNumber(product.units)} ${t("units")} · ${formatCurrency(product.revenue)}`,
                      }))}
                    />
                  ) : (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      {t("No records found")}
                    </p>
                  )}
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Recent activity"
                  action={<ViewAllLink href="/audit-logs" />}
                />
                <div className="px-5 pb-5 pt-5">
                  <ActivityFeed items={data.recentActivity.slice(0, 6)} />
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </RouteGuard>
  );
}
