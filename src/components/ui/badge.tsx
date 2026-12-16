"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium capitalize",
  {
    variants: {
      tone: {
        neutral: "bg-muted text-muted-foreground",
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        danger: "bg-danger-soft text-danger",
        info: "bg-info-soft text-info",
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
