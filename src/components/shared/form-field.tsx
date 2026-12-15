"use client";

import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/i18n-provider";

export function FormField({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{t(label)}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{t(error)}</p> : null}
    </div>
  );
}
