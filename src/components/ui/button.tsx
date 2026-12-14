"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_10px_24px_color-mix(in_srgb,var(--primary)_22%,transparent)] hover:-translate-y-0.5 hover:bg-primary/90",
        secondary:
          "bg-secondary text-secondary-foreground hover:-translate-y-0.5 hover:bg-secondary/85",
        outline:
          "border border-border bg-card/85 text-foreground shadow-sm hover:-translate-y-0.5 hover:border-ring/60 hover:bg-muted/70",
        ghost: "text-foreground hover:bg-muted/75",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[0_10px_24px_color-mix(in_srgb,var(--destructive)_18%,transparent)] hover:-translate-y-0.5 hover:bg-destructive/90",
      },
      size: {
        default: "h-10 px-3",
        sm: "h-8 px-2.5 text-xs",
        icon: "h-10 w-10 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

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

export function Button({ className, variant, size, children, ...props }: ButtonProps) {
  const { t } = useI18n();

  return (
    <button className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {translateNode(children, t)}
    </button>
  );
}
