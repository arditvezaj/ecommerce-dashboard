"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/i18n-provider";

const success = new Set(["active", "available", "paid", "fulfilled", "delivered", "approved", "received", "completed", "succeeded", "published"]);
const warning = new Set(["pending", "partial", "backorder", "draft", "unfulfilled", "partially_refunded", "requested", "processing", "ordered", "partially_received", "open"]);
const danger = new Set(["cancelled", "refunded", "failed", "out-of-stock", "suspended", "deactivated", "unavailable", "rejected", "expired"]);
const info = new Set(["shipped", "waiting_customer"]);

export function StatusBadge({ value }: { value?: string | null }) {
  const { t } = useI18n();
  const label = value || "unknown";
  const normalized = label.toLowerCase();
  const tone = success.has(normalized)
    ? "success"
    : warning.has(normalized)
      ? "warning"
      : danger.has(normalized)
        ? "danger"
        : info.has(normalized)
          ? "info"
          : "neutral";

  return <Badge tone={tone}>{t(label).replace(/[-_]/g, " ")}</Badge>;
}
