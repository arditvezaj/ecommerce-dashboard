"use client";

import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import { getErrorMessage, getErrorRequestId } from "@/lib/errors";

export function ErrorState({ error }: { error: unknown }) {
  const { t } = useI18n();
  const requestId = getErrorRequestId(error);

  return (
    <div className="flex min-h-40 items-start gap-3 rounded-lg border border-red-200 bg-red-50/90 p-4 text-red-900 shadow-sm dark:border-red-900 dark:bg-red-950/60 dark:text-red-100">
      <div className="rounded-md bg-red-100 p-2 dark:bg-red-900/60">
        <AlertTriangle className="h-5 w-5 shrink-0" />
      </div>
      <div>
        <p className="font-semibold">{t("Something went wrong")}</p>
        <p className="mt-1 text-sm">{getErrorMessage(error)}</p>
        {requestId ? (
          <p className="mt-2 font-mono text-xs opacity-80">
            {t("Request ID")}: {requestId}
          </p>
        ) : null}
      </div>
    </div>
  );
}
