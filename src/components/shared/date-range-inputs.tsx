"use client";

import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/i18n-provider";
import type { DateRange } from "@/lib/date-range";

/** First and last day (both included). */
export function DateRangeInputs({
  from,
  to,
  onChange,
}: DateRange & { onChange: (range: DateRange) => void }) {
  const { t } = useI18n();

  return (
    <>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="shrink-0">{t("From")}</span>
        <Input type="date" value={from} max={to || undefined} onChange={(event) => onChange({ from: event.target.value, to })} />
      </label>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="shrink-0">{t("To")}</span>
        <Input type="date" value={to} min={from || undefined} onChange={(event) => onChange({ from, to: event.target.value })} />
      </label>
    </>
  );
}
