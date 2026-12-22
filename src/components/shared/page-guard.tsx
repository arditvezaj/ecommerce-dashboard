"use client";

import { usePathname } from "next/navigation";
import { RouteGuard } from "@/components/shared/route-guard";
import { routeTrail } from "@/constants/routes";

/** Checks access before the page renders, so a page the user may not open never requests its data. */
export function PageGuard({ children }: { children: React.ReactNode }) {
  const route = routeTrail(usePathname()).at(-1);

  return route ? (
    <RouteGuard module={route.module} action={route.action}>
      {children}
    </RouteGuard>
  ) : (
    children
  );
}
