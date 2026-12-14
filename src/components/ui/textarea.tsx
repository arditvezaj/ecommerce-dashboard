"use client";

import * as React from "react";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  const { t } = useI18n();

  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-md border border-input bg-card/85 px-3 py-2 text-sm outline-none transition-all placeholder:text-muted-foreground hover:border-ring/40 focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
      aria-label={typeof props["aria-label"] === "string" ? t(props["aria-label"]) : props["aria-label"]}
      placeholder={typeof props.placeholder === "string" ? t(props.placeholder) : props.placeholder}
    />
  );
}
