"use client";

import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

const toneStyles = {
  teal: {
    color: "var(--chart-1)",
    background: "color-mix(in srgb, var(--chart-1) 12%, transparent)",
  },
  indigo: {
    color: "var(--chart-2)",
    background: "color-mix(in srgb, var(--chart-2) 12%, transparent)",
  },
  amber: {
    color: "var(--chart-3)",
    background: "color-mix(in srgb, var(--chart-3) 14%, transparent)",
  },
  rose: {
    color: "var(--chart-4)",
    background: "color-mix(in srgb, var(--chart-4) 12%, transparent)",
  },
  sky: {
    color: "var(--chart-5)",
    background: "color-mix(in srgb, var(--chart-5) 12%, transparent)",
  },
};

export type SectionTone = keyof typeof toneStyles;

export function SectionPanel({
  title,
  description,
  icon: Icon,
  tone = "teal",
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  tone?: SectionTone;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  const style = toneStyles[tone];

  return (
    <section className={cn("surface-panel overflow-hidden rounded-lg", className)}>
      <div
        className="grid gap-3 border-b border-border/70 p-4 sm:grid-cols-[1fr_auto] sm:items-center"
        style={{
          background: `linear-gradient(90deg, ${style.background}, transparent 72%)`,
        }}
      >
        <div className="flex min-w-0 items-start gap-3">
          {Icon ? (
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg shadow-sm"
              style={{ backgroundColor: style.background, color: style.color }}
            >
              <Icon className="h-5 w-5" />
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="font-semibold">{t(title)}</h2>
            {description ? (
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t(description)}</p>
            ) : null}
          </div>
        </div>
        {action ? <div className="flex items-center gap-2">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function VisualRow({
  title,
  description,
  icon: Icon,
  tone = "teal",
  meta,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  tone?: SectionTone;
  meta?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const style = toneStyles[tone];

  return (
    <div className="grid gap-3 rounded-lg bg-muted/35 p-3 transition-colors hover:bg-muted/55 md:grid-cols-[1fr_auto] md:items-center">
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: style.background, color: style.color }}
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          <p className="truncate font-medium">{title}</p>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {meta}
        {action}
      </div>
    </div>
  );
}

export function MetricChip({
  label,
  value,
  tone = "teal",
}: {
  label: string;
  value: string;
  tone?: SectionTone;
}) {
  const { t } = useI18n();
  const style = toneStyles[tone];

  return (
    <div
      className="rounded-lg p-3"
      style={{
        background: `linear-gradient(135deg, ${style.background}, color-mix(in srgb, var(--card) 82%, transparent))`,
      }}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(label)}</p>
      <p className="mt-1 text-xl font-semibold" style={{ color: style.color }}>
        {value}
      </p>
    </div>
  );
}
