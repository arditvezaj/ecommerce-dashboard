"use client";

import * as React from "react";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

function translateOptions(children: React.ReactNode, t: (key: string) => string): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) {
      return typeof child === "string" ? t(child) : child;
    }

    if (child.type !== "option") {
      return child;
    }

    const optionChildren = child.props.children;
    return React.cloneElement(child, {
      children: typeof optionChildren === "string" ? t(optionChildren) : optionChildren,
    });
  });
}

export function Select({ className, children, ...props }: SelectProps) {
  const { t } = useI18n();

  return (
    <select
      className={cn(
        "h-10 w-full rounded-md border border-input bg-card/85 px-3 text-sm outline-none transition-all hover:border-ring/40 focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
      aria-label={typeof props["aria-label"] === "string" ? t(props["aria-label"]) : props["aria-label"]}
    >
      {translateOptions(children, t)}
    </select>
  );
}
