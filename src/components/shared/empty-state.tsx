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
    <div className="m-4 flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-8 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{t(title)}</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{t(description)}</p>
      </div>
      {action}
    </div>
  );
}
