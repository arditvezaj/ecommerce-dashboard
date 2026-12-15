"use client";

import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

/*
 * Tone names are kept for API compatibility; each maps to a shade of the
 * green palette (forest, emerald, teal, sage). "amber" stays warm because
 * it marks things that need attention.
 */
const toneStyles = {
  teal: { color: "var(--green-1)" },
  indigo: { color: "var(--green-4)" },
  sky: { color: "var(--green-2)" },
  amber: { color: "var(--warning)" },
  rose: { color: "var(--green-5)" },
} as const;

const tint = (color: string, amount: number) =>
  `color-mix(in srgb, ${color} ${amount}%, transparent)`;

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
    <section className={cn("surface-panel overflow-hidden rounded-2xl", className)}>
      <div
        className="grid gap-3 border-b border-border px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center"
        style={{ background: `linear-gradient(90deg, ${tint(style.color, 7)}, transparent 65%)` }}
      >
        <div className="flex min-w-0 items-center gap-3">
          {Icon ? (
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: tint(style.color, 14), color: style.color }}
            >
              <Icon className="h-4 w-4" />
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-tight">{t(title)}</h2>
            {description ? (
              <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
                {t(description)}
              </p>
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
    <div className="grid gap-3 rounded-lg border border-border px-3.5 py-3 transition-colors hover:bg-muted/40 md:grid-cols-[1fr_auto] md:items-center">
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: tint(style.color, 13), color: style.color }}
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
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
      className="relative overflow-hidden rounded-xl border border-border bg-card px-4 py-3"
      style={{ background: `linear-gradient(135deg, ${tint(style.color, 9)}, var(--card) 70%)` }}
    >
      <span
        className="absolute inset-y-3 left-0 w-1 rounded-r-full"
        style={{ backgroundColor: style.color }}
        aria-hidden
      />
      <p className="text-xs font-medium text-muted-foreground">{t(label)}</p>
      <p
        className="mt-1 truncate text-lg font-semibold tracking-tight tabular-nums"
        style={{ color: style.color }}
      >
        {value}
      </p>
    </div>
  );
}
