"use client";

import { useI18n } from "@/i18n/i18n-provider";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { formatNumber } from "@/lib/utils";

type SalesPoint = {
  label: string;
  revenue: number;
  orders: number;
};

const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const linePoints = (
  data: readonly SalesPoint[],
  valueKey: "revenue" | "orders",
  width: number,
  height: number,
  padding: number,
) => {
  const max = Math.max(...data.map((point) => point[valueKey]), 1);
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;

  return data.map((point, index) => {
    const x = padding + (innerWidth / Math.max(data.length - 1, 1)) * index;
    const y = height - padding - (point[valueKey] / max) * innerHeight;
    return { x, y, point };
  });
};

export function RevenueAreaChart({ data }: { data: readonly SalesPoint[] }) {
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();
  const width = 720;
  const height = 300;
  const padding = 32;
  const revenuePoints = linePoints(data, "revenue", width, height, padding);
  const orderPoints = linePoints(data, "orders", width, height, padding);
  const linePath = revenuePoints.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const ordersPath = orderPoints.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const baseline = height - padding;
  const areaPath = `${linePath} L ${revenuePoints.at(-1)?.x ?? padding} ${baseline} L ${padding} ${baseline} Z`;
  const maxRevenue = Math.max(...data.map((point) => point.revenue), 1);

  return (
    <div className="relative overflow-hidden rounded-lg border border-border/70 bg-card/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{t("Sales and order trend")}</h2>
          <p className="text-sm text-muted-foreground">{t("Revenue and order volume by day")}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-(--chart-1)" />
            {t("Revenue")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-(--chart-2)" />
            {t("Orders")}
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[280px] w-full" role="img" aria-label={t("Sales and order trend chart")}>
        <defs>
          <linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }).map((_, index) => {
          const y = padding + ((height - padding * 2) / 4) * index;
          const value = Math.round(maxRevenue - (maxRevenue / 4) * index);
          return (
            <g key={index}>
              <line x1={padding} x2={width - padding} y1={y} y2={y} stroke="var(--border)" strokeOpacity="0.65" strokeDasharray="4 8" />
              <text x={padding - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[10px]">
                {formatCurrency(value)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="url(#revenue-fill)" />
        <path d={linePath} fill="none" stroke="var(--chart-1)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d={ordersPath} fill="none" stroke="var(--chart-2)" strokeWidth="3" strokeDasharray="7 8" strokeLinecap="round" strokeLinejoin="round" />
        {revenuePoints.map(({ x, y, point }) => (
          <g key={point.label}>
            <circle cx={x} cy={y} r="5" fill="var(--card)" stroke="var(--chart-1)" strokeWidth="3">
              <title>
                {point.label}: {formatCurrency(point.revenue)} / {formatNumber(point.orders)} {t("orders")}
              </title>
            </circle>
            <text x={x} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px] font-medium">
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DonutGauge({
  value,
  total,
  label,
  caption,
  color = "var(--chart-2)",
}: {
  value: number;
  total: number;
  label: string;
  caption: string;
  color?: string;
}) {
  const { t } = useI18n();
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(Math.max(value / Math.max(total, 1), 0), 1);
  const offset = circumference * (1 - ratio);

  return (
    <div className="flex items-center gap-4 rounded-lg border border-border/70 bg-card/70 p-4">
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0 -rotate-90" aria-label={t(label)}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--muted)" strokeWidth="10" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div>
        <p className="text-sm font-medium text-muted-foreground">{t(label)}</p>
        <p className="mt-1 text-2xl font-semibold">{formatNumber(value)}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t(caption)}</p>
      </div>
    </div>
  );
}

export function HorizontalBars({
  items,
}: {
  items: ReadonlyArray<{ label: string; value: number; caption?: string }>;
}) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={item.label} className="space-y-2">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="font-medium">{item.label}</span>
            <span className="text-muted-foreground">{item.caption ?? formatNumber(item.value)}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(8, (item.value / max) * 100)}%`,
                backgroundColor: chartColors[index % chartColors.length],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
