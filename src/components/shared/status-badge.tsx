"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/i18n-provider";

const success = new Set(["active", "available", "paid", "fulfilled", "delivered", "approved"]);
const warning = new Set(["pending", "partial", "backorder", "draft", "unfulfilled"]);
const danger = new Set(["cancelled", "refunded", "failed", "out-of-stock", "suspended", "deactivated", "unavailable", "rejected"]);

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
        : "neutral";

  return <Badge tone={tone}>{t(label).replace(/-/g, " ")}</Badge>;
}
