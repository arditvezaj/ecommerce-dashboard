"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ADMIN_ROUTES } from "@/constants/routes";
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
  const pathname = usePathname();
  const group = ADMIN_ROUTES.find((route) => route.href === pathname)?.group;

  return (
    <div className="px-4 pt-6 sm:px-8 sm:pt-8">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(120deg,var(--accent)_0%,var(--card)_65%)] px-5 py-5 sm:px-6">
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-2xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t(group ?? "Workspace")}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {t(title)}
            </h1>
            {description ? (
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                {t(description)}
              </p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
