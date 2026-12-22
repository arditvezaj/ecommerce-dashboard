import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A link that looks like a button. */
export function LinkButton({
  href,
  variant = "outline",
  children,
}: {
  href: string;
  variant?: "outline" | "primary";
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium",
        variant === "primary"
          ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
          : "border border-border bg-card hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
