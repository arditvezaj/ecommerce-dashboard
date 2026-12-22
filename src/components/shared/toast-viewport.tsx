"use client";

import { useEffect } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import { useToastStore, type ToastMessage } from "@/stores/toast-store";

const TOAST_DURATION_MS = 15200;

const toneIcon = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const toneStyle = {
  success: { icon: "bg-success-soft text-success", progress: "bg-success/60" },
  error: { icon: "bg-danger-soft text-danger", progress: "bg-danger/60" },
  info: { icon: "bg-info-soft text-info", progress: "bg-info/60" },
};

function ToastItem({ toast }: { toast: ToastMessage }) {
  const removeToast = useToastStore((state) => state.removeToast);
  const { t } = useI18n();
  const Icon = toneIcon[toast.tone];
  const style = toneStyle[toast.tone];

  useEffect(() => {
    const timeout = window.setTimeout(
      () => removeToast(toast.id),
      TOAST_DURATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [removeToast, toast.id]);

  return (
    <div
      className={cn(
        "toast-enter pointer-events-auto relative w-full overflow-hidden rounded-xl border border-border bg-popover p-4 pr-11 text-popover-foreground shadow-lg",
      )}
      role={toast.tone === "error" ? "alert" : "status"}
    >
      <div className="relative flex items-center gap-3">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            style.icon,
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-sm font-semibold leading-5">{t(toast.title)}</p>
          {toast.description ? (
            <p className="mt-1 whitespace-pre-line text-sm leading-5 text-muted-foreground">
              {t(toast.description)}
            </p>
          ) : null}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-5 h-8 w-8 rounded-md text-muted-foreground opacity-75 hover:bg-muted hover:text-foreground hover:opacity-100"
        onClick={() => removeToast(toast.id)}
        aria-label={t("Close")}
      >
        <X className="h-4 w-4" />
      </Button>
      <div
        className={cn(
          "toast-progress absolute bottom-0 left-0 h-0.5 w-full origin-left",
          style.progress,
        )}
        style={{ animationDuration: `${TOAST_DURATION_MS}ms` }}
      />
    </div>
  );
}

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);

  // At the top: dialogs keep their save buttons at the bottom.
  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-60 mx-auto flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
