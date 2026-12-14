"use client";

import { useCan } from "@/features/auth/hooks/use-current-permissions";
import type { ModuleKey, PermissionAction } from "@/types/permissions";

export function PermissionGate({
  module,
  action,
  children,
  fallback = null,
}: {
  module: ModuleKey;
  action: PermissionAction;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const allowed = useCan(module, action);
  return allowed ? children : fallback;
}
