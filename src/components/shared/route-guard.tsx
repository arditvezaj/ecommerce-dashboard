"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROUTES } from "@/constants/routes";
import { useCurrentPermissions, usePermissionsReady } from "@/features/auth/hooks/use-current-permissions";
import { canAccess } from "@/lib/permissions";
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
  const permissions = useCurrentPermissions();
  const permissionsReady = usePermissionsReady();
  const allowed = canAccess(permissions, module, action);
  // Where to send someone who cannot open this page (e.g. an intern on the overview).
  const homeHref =
    ADMIN_ROUTES.find((route) => canAccess(permissions, route.module, route.action))?.href ?? "/profile";
  const { t } = useI18n();

  useEffect(() => {
    if (hasHydrated && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hasHydrated, pathname, router, user]);

  // The overview is the post-login landing page: skip it for roles without access.
  const redirectHome = permissionsReady && !allowed && module === "dashboard" && homeHref !== pathname;
  useEffect(() => {
    if (redirectHome) {
      router.replace(homeHref);
    }
  }, [homeHref, redirectHome, router]);

  if (!hasHydrated || !user || !permissionsReady || redirectHome) {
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
          href={homeHref}
          className="inline-flex h-10 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
        >
          {t("Return to overview")}
        </Link>
      </div>
    );
  }

  return children;
}
