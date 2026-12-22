"use client";

import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import { getErrorMessage, getErrorRequestId } from "@/lib/errors";

export function ErrorState({ error }: { error: unknown }) {
  const { t } = useI18n();
  const requestId = getErrorRequestId(error);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft p-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-danger">
        <AlertTriangle className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{t("Something went wrong")}</p>
        <p className="mt-0.5 whitespace-pre-line text-sm text-muted-foreground">{getErrorMessage(error)}</p>
        {requestId ? (
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            {t("Request ID")}: {requestId}
          </p>
        ) : null}
      </div>
    </div>
  );
}
