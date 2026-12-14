"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { useI18n } from "@/i18n/i18n-provider";
import { useAuthStore } from "@/stores/auth-store";
import type { ModuleKey, PermissionAction } from "@/types/permissions";

export function RouteGuard({
  module,
  action,
  children,
}: {
  module: ModuleKey;
  action: PermissionAction;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const allowed = useCan(module, action);
  const { t } = useI18n();

  useEffect(() => {
    if (hasHydrated && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hasHydrated, pathname, router, user]);

  if (!hasHydrated || !user) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="rounded-full bg-muted p-4">
          <ShieldAlert className="h-8 w-8 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">{t("Permission required")}</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {t("Your current role does not include access to this module. Ask an administrator to update your role or user override.")}
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
        >
          {t("Return to overview")}
        </Link>
      </div>
    );
  }

  return children;
}
