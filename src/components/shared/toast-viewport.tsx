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
  success: {
    rail: "bg-emerald-500",
    icon: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800",
    glow: "before:bg-emerald-400/16",
    progress: "bg-emerald-500",
  },
  error: {
    rail: "bg-red-500",
    icon: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/70 dark:text-red-300 dark:ring-red-800",
    glow: "before:bg-red-400/16",
    progress: "bg-red-500",
  },
  info: {
    rail: "bg-sky-500",
    icon: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:ring-sky-800",
    glow: "before:bg-sky-400/16",
    progress: "bg-sky-500",
  },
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
        "toast-enter pointer-events-auto relative w-full overflow-hidden rounded-lg border border-border/80 bg-popover/95 p-4 pr-11 text-popover-foreground shadow-[0_18px_42px_color-mix(in_srgb,#0f172a_18%,transparent)] backdrop-blur-xl",
        "before:pointer-events-none before:absolute before:-right-12 before:-top-12 before:h-28 before:w-28 before:rounded-full before:blur-2xl before:content-['']",
        "dark:shadow-[0_20px_48px_color-mix(in_srgb,#000_45%,transparent)]",
        style.glow,
      )}
      role={toast.tone === "error" ? "alert" : "status"}
    >
      <div className={cn("absolute inset-y-0 left-0 w-1", style.rail)} />
      <div className="relative flex items-center gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-md ring-1",
            style.icon,
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-sm font-semibold leading-5">{t(toast.title)}</p>
          {toast.description ? (
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {t(toast.description)}
            </p>
          ) : null}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-5 h-8 w-8 rounded-md text-muted-foreground opacity-75 hover:bg-muted/80 hover:text-foreground hover:opacity-100"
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

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-60 flex flex-col gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[min(24rem,calc(100vw-2rem))]">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
