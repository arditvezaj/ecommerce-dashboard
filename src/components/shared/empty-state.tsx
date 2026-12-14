"use client";

import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  const { t } = useI18n();

  return (
    <div className="m-4 flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/25 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-card shadow-sm">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <div>
        <p className="font-semibold text-foreground">{t(title)}</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{t(description)}</p>
      </div>
      {action}
    </div>
  );
}
