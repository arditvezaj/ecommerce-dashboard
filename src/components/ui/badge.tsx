"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-6 items-center rounded-md border px-2 text-xs font-semibold capitalize",
  {
    variants: {
      tone: {
        neutral: "border-border bg-muted/80 text-muted-foreground",
        success:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
        warning:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
        danger:
          "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200",
        info:
          "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

function translateNode(node: React.ReactNode, t: (key: string) => string): React.ReactNode {
  if (typeof node === "string") {
    return t(node);
  }

  if (Array.isArray(node)) {
    return node.map((item, index) => (
      <React.Fragment key={index}>{translateNode(item, t)}</React.Fragment>
    ));
  }

  return node;
}

export function Badge({ className, tone, children, ...props }: BadgeProps) {
  const { t } = useI18n();

  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {translateNode(children, t)}
    </span>
  );
}
