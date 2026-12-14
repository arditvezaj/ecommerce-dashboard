"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/i18n-provider";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  const { t } = useI18n();

  return (
    <div className="border-b border-border/70 px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-3 rounded-lg border border-border/70 bg-card/70 p-4 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-primary">{t("Workspace")}</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">{t(title)}</h1>
          {description ? <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t(description)}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
