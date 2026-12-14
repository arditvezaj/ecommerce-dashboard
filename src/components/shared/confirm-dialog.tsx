"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  pending = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <Dialog open={open} title={t(title)} description={t(description)} onClose={onClose} className="max-w-md">
      <div className="space-y-4">
        <div
          className={cn(
            "flex gap-3 rounded-lg border p-4",
            destructive
              ? "border-red-200 bg-red-50 text-red-950 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-100"
              : "border-border bg-muted/55",
          )}
        >
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              destructive
                ? "bg-red-100 text-red-700 dark:bg-red-900/70 dark:text-red-200"
                : "bg-primary/10 text-primary",
            )}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold">{t("Confirm this action")}</p>
            <p className="text-sm text-muted-foreground">{t(description)}</p>
          </div>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
          Cancel
        </Button>
        <Button
          type="button"
          variant={destructive ? "destructive" : "default"}
          onClick={onConfirm}
          disabled={pending}
        >
          {pending ? t("Working...") : t(confirmLabel)}
        </Button>
      </div>
    </Dialog>
  );
}
