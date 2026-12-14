"use client";

import * as React from "react";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  const { t } = useI18n();

  return (
    <input
      className={cn(
        "h-10 w-full rounded-md border border-input bg-card/85 px-3 text-sm outline-none transition-all placeholder:text-muted-foreground hover:border-ring/40 focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
      aria-label={typeof props["aria-label"] === "string" ? t(props["aria-label"]) : props["aria-label"]}
      placeholder={typeof props.placeholder === "string" ? t(props.placeholder) : props.placeholder}
    />
  );
}
