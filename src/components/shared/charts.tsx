"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/i18n-provider";
import {
  useAppSettings,
  useCurrencyFormatter,
} from "@/features/settings/hooks/use-app-settings";
import { cn, formatNumber } from "@/lib/utils";

type SalesPoint = {
  label: string;
  revenue: number;
  orders: number;
};

type Point = { x: number; y: number };

const barColors = ["var(--green-1)", "var(--green-2)", "var(--green-4)", "var(--green-3)", "var(--green-5)"];

/** Smooth curve through points (Catmull-Rom converted to cubic Béziers). */
function smoothPath(points: readonly Point[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const tension = 0.18;
    const c1x = p1.x + (p2.x - p0.x) * tension;
    // Clamp control points between the segment's endpoints so the curve
    // never overshoots (e.g. dipping below the zero baseline).
    const low = Math.min(p1.y, p2.y);
    const high = Math.max(p1.y, p2.y);
    const clamp = (value: number) => Math.min(Math.max(value, low), high);
    const c1y = clamp(p1.y + (p2.y - p0.y) * tension);
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = clamp(p2.y - (p3.y - p1.y) * tension);
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

function useCompactCurrency() {
  const { defaultCurrency } = useAppSettings();
  return useMemo(() => {
    const formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: defaultCurrency,
      notation: "compact",
      maximumFractionDigits: 1,
    });
    return (value: number) => formatter.format(value);
  }, [defaultCurrency]);
}

export function RevenueAreaChart({
  data,
  className,
}: {
  data: readonly SalesPoint[];
  className?: string;
}) {
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();
  const formatCompact = useCompactCurrency();
  const [hovered, setHovered] = useState<number | null>(null);

  const width = 760;
  const height = 260;
  const padX = 8;
  const padTop = 12;
  const padBottom = 28;
  const innerWidth = width - padX * 2;
  const innerHeight = height - padTop - padBottom;
  const baseline = height - padBottom;

  const maxRevenue = Math.max(...data.map((point) => point.revenue), 1);
  const maxOrders = Math.max(...data.map((point) => point.orders), 1);
  const step = innerWidth / Math.max(data.length - 1, 1);

  const revenuePoints = data.map((point, index) => ({
    x: padX + step * index,
    y: baseline - (point.revenue / maxRevenue) * innerHeight,
  }));
  const orderPoints = data.map((point, index) => ({
    x: padX + step * index,
    y: baseline - (point.orders / maxOrders) * innerHeight * 0.85,
  }));

  const linePath = smoothPath(revenuePoints);
  const ordersPath = smoothPath(orderPoints);
  const areaPath = revenuePoints.length
    ? `${linePath} L ${revenuePoints.at(-1)!.x} ${baseline} L ${revenuePoints[0].x} ${baseline} Z`
    : "";

  const labelEvery = Math.max(1, Math.ceil(data.length / 8));
  const gridLines = [0, 0.5, 1];
  const active = hovered !== null ? data[hovered] : null;
  const activePoint = hovered !== null ? revenuePoints[hovered] : null;

  if (data.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
        {t("No records found")}
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <div className="flex">
        <div className="relative hidden w-14 shrink-0 sm:block" aria-hidden>
          {gridLines.map((ratio) => (
            <span
              key={ratio}
              className="absolute right-3 -translate-y-1/2 text-[11px] tabular-nums text-muted-foreground"
              style={{ top: `${((padTop + innerHeight * (1 - ratio)) / height) * 100}%` }}
            >
              {formatCompact(maxRevenue * ratio)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[260px] w-full overflow-visible"
            preserveAspectRatio="none"
            role="img"
            aria-label={t("Sales and order trend chart")}
            onMouseLeave={() => setHovered(null)}
          >
            <defs>
              <linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {gridLines.map((ratio) => {
              const y = padTop + innerHeight * (1 - ratio);
              return (
                <line
                  key={ratio}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={ratio === 0 ? undefined : "3 5"}
                />
              );
            })}
            <path d={areaPath} fill="url(#revenue-fill)" />
            <path
              d={ordersPath}
              fill="none"
              stroke="var(--chart-3)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={linePath}
              fill="none"
              stroke="var(--chart-1)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {activePoint ? (
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={padTop}
                y2={baseline}
                stroke="var(--muted-foreground)"
                strokeOpacity="0.35"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            {data.map((point, index) => (
              <rect
                key={`${point.label}-${index}`}
                x={padX + step * index - step / 2}
                y={0}
                width={Math.max(step, 1)}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHovered(index)}
              />
            ))}
          </svg>
          {activePoint ? (
            <span
              className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-(--chart-1) shadow-sm"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                top: `${(activePoint.y / height) * 100}%`,
              }}
            />
          ) : null}
          {active && activePoint ? (
            <div
              className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                transform: `translateX(${activePoint.x > width * 0.7 ? "calc(-100% - 12px)" : "12px"})`,
              }}
            >
              <p className="font-medium text-foreground">{active.label}</p>
              <div className="mt-1.5 flex items-center justify-between gap-4 text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-(--chart-1)" />
                  {t("Revenue")}
                </span>
                <span className="font-medium tabular-nums text-foreground">
                  {formatCurrency(active.revenue)}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-4 text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-(--chart-3)" />
                  {t("Orders")}
                </span>
                <span className="font-medium tabular-nums text-foreground">
                  {formatNumber(active.orders)}
                </span>
              </div>
            </div>
          ) : null}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5" aria-hidden>
            {data.map((point, index) =>
              index % labelEvery === 0 &&
              (index === data.length - 1 || data.length - 1 - index >= labelEvery / 2) ? (
                <span
                  key={`${point.label}-${index}`}
                  className={cn(
                    "absolute -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground",
                    // On phones show every second label so dates don't collide.
                    (index / labelEvery) % 2 === 1 && "hidden sm:block",
                    index === 0 && "translate-x-0",
                    index === data.length - 1 && "-translate-x-full",
                  )}
                  style={{ left: `${((padX + step * index) / width) * 100}%` }}
                >
                  {point.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChartLegend() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="h-0.5 w-3.5 rounded-full bg-(--chart-1)" />
        {t("Revenue")}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-0.5 w-3.5 rounded-full border-t-2 border-dashed border-(--chart-3)" />
        {t("Orders")}
      </span>
    </div>
  );
}

export function DonutGauge({
  value,
  total,
  label,
  caption,
  color = "var(--chart-1)",
}: {
  value: number;
  total: number;
  label: string;
  caption: string;
  color?: string;
}) {
  const { t } = useI18n();
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(Math.max(value / Math.max(total, 1), 0), 1);
  const offset = circumference * (1 - ratio);

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-16 w-16 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-label={t(label)}>
          <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--muted)" strokeWidth="9" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums">
          {Math.round(ratio * 100)}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">{t(label)}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <span className="font-medium tabular-nums text-foreground">{formatNumber(value)}</span>{" "}
          {t(caption)}
        </p>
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
    <ol className="space-y-4">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className="flex items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-semibold tabular-nums text-accent-foreground">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="truncate font-medium">{item.label}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {item.caption ?? formatNumber(item.value)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(4, (item.value / max) * 100)}%`,
                  background: `linear-gradient(90deg, ${barColors[index % barColors.length]}, color-mix(in srgb, ${barColors[index % barColors.length]} 60%, var(--chart-5)))`,
                }}
              />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Sparkline({
  values,
  color = "var(--chart-1)",
  className,
}: {
  values: readonly number[];
  color?: string;
  className?: string;
}) {
  const width = 120;
  const height = 36;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const step = width / Math.max(values.length - 1, 1);
  const points = values.map((value, index) => ({
    x: index * step,
    y: height - 3 - ((value - min) / span) * (height - 6),
  }));
  const line = smoothPath(points);
  const id = `spark-${color.replace(/[^a-z0-9]/gi, "")}`;

  if (values.length < 2) return null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn("h-9 w-full", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L ${width} ${height} L 0 ${height} Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
