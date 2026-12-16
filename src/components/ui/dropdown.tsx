"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DropdownProps = {
  label: React.ReactNode;
  children: React.ReactNode;
  align?: "left" | "right";
  /** Render the trigger as a bare icon button without the chevron. */
  iconTrigger?: boolean;
  ariaLabel?: string;
};

export function Dropdown({
  label,
  children,
  align = "right",
  iconTrigger = false,
  ariaLabel,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close whenever the route changes (e.g. after picking a link inside the menu).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <Button
        type="button"
        variant={iconTrigger ? "ghost" : "outline"}
        size={iconTrigger ? "icon" : "default"}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={iconTrigger ? "h-9 w-9 text-muted-foreground hover:text-foreground" : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        {iconTrigger ? null : <ChevronDown className="h-4 w-4" />}
      </Button>
      {open ? (
        <div
          className={cn(
            "absolute z-40 mt-2 min-w-56 rounded-xl border border-border bg-popover p-1.5 shadow-lg",
            align === "right" ? "right-0" : "left-0",
          )}
          onClick={(event) => {
            // Selecting a link or a menu item closes the menu.
            if ((event.target as HTMLElement).closest("a[href], [data-dropdown-close]")) {
              setOpen(false);
            }
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function DropdownItem({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
