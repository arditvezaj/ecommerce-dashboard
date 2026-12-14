"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Boxes,
  ChevronLeft,
  CheckCircle2,
  ClipboardList,
  Command,
  FolderTree,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageSearch,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  TicketPercent,
  UserRound,
  Contact,
  Users,
  Warehouse,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Dropdown } from "@/components/ui/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROUTES, type AdminRoute } from "@/constants/routes";
import { canAccess } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth-service";
import { useCurrentPermissions } from "@/features/auth/hooks/use-current-permissions";
import { useSettingsOverview } from "@/features/settings/hooks/use-settings-overview";
import { useAppSettings } from "@/features/settings/hooks/use-app-settings";
import { useI18n } from "@/i18n/i18n-provider";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

const routeIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  Overview: LayoutDashboard,
  Products: Package,
  Categories: FolderTree,
  Inventory: Warehouse,
  Orders: ClipboardList,
  Deals: TicketPercent,
  Reviews: Star,
  Profile: UserRound,
  Customers: Contact,
  Users,
  Permissions: ShieldCheck,
  Notifications: Bell,
  "Audit Logs": History,
  Settings,
};

function BrandMark({ collapsed = false }: { collapsed?: boolean }) {
  const { t } = useI18n();
  const { storeName, storeLogoUrl } = useAppSettings();
  const brandName = storeName.trim() || "Ecommerce";
  return (
    <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-card shadow-[0_14px_28px_color-mix(in_srgb,var(--primary)_28%,transparent)]">
        {storeLogoUrl ? (
          // Uploaded logos can live on any host, so skip next/image's domain allow-list.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={storeLogoUrl} alt={brandName} className="h-full w-full object-cover" />
        ) : (
          <Image
            src="/brand/app-icon.png"
            alt={t("Ecommerce Admin")}
            fill
            sizes="40px"
            className="object-cover"
            priority
          />
        )}
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-400" />
      </span>
      {!collapsed ? (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-bold uppercase">{brandName}</span>
          <span className="block truncate text-[11px] font-medium text-muted-foreground">
            {t("Commerce operations")}
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function SidebarNav({ routes }: { routes: readonly AdminRoute[] }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen,
  );
  const groups = ["Operations", "People", "Platform"] as const;

  return (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => {
        const groupRoutes = routes.filter((route) => route.group === group);
        if (groupRoutes.length === 0) {
          return null;
        }

        return (
          <div key={group} className="space-y-1.5">
            {!collapsed ? (
              <p className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                {t(group)}
              </p>
            ) : null}
            {groupRoutes.map((route) => {
              const Icon = routeIcons[route.label] ?? Boxes;
              const active = pathname === route.href;
              return (
                <Link
                  key={route.href}
                  href={route.href}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={cn(
                    "group relative flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-sm font-semibold transition-all duration-200",
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_12px_28px_color-mix(in_srgb,var(--primary)_18%,transparent)] hover:bg-primary/88"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                    collapsed && "justify-center",
                  )}
                  title={collapsed ? t(route.label) : undefined}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors",
                      active
                        ? "bg-white/16 text-primary-foreground group-hover:bg-white/20 group-hover:text-primary-foreground"
                        : "bg-card/65 text-muted-foreground group-hover:text-primary",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {!collapsed ? <span>{t(route.label)}</span> : null}
                  {active && !collapsed ? (
                    <span className="ml-auto h-2 w-2 rounded-full bg-primary-foreground/80" />
                  ) : null}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

function Sidebar({ routes }: { routes: readonly AdminRoute[] }) {
  const router = useRouter();
  const { t } = useI18n();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const setCollapsed = useUiStore((state) => state.setSidebarCollapsed);
  const user = useAuthStore((state) => state.user);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const logout = useAuthStore((state) => state.logout);

  const signOut = async () => {
    if (refreshToken) {
      await authService.logout(refreshToken).catch(() => undefined);
    }

    logout();
    router.replace("/login");
  };

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 p-3 transition-[width] duration-300 lg:flex",
        collapsed ? "w-24" : "w-72",
      )}
    >
      <div className="relative w-full">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
          className="absolute -right-3 top-5 z-10 h-9 w-9 rounded-full bg-card shadow-lg"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
        <div className="surface-panel flex h-full min-h-0 w-full flex-col overflow-hidden rounded-xl bg-surface-strong/92">
          <div className="border-b border-border/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <BrandMark collapsed={collapsed} />
            </div>
            {!collapsed ? (
              <div className="mt-4 rounded-lg border border-border/70 bg-muted/35 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {t("REST API connected")}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-3/4 rounded-full bg-primary" />
                </div>
              </div>
            ) : null}
          </div>
          <SidebarNav routes={routes} />
          <div className="border-t border-border/70 p-3">
            {!collapsed ? (
              <div className="rounded-lg bg-muted/35 p-3">
                <div className="mb-3 flex items-center gap-2">
                  {user?.avatarUrl ? (
                    <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border bg-card">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="h-full w-full object-cover"
                      />
                    </span>
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                      {user?.name
                        ?.split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2) ?? "AC"}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {user?.name ?? t("Account")}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.roleName ?? t("Signed in")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={signOut}
                  className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-left text-sm font-semibold text-red-700 transition-all hover:-translate-y-0.5 hover:bg-red-100 hover:shadow-sm dark:border-red-900/70 dark:bg-red-950/35 dark:text-red-200 dark:hover:bg-red-950/60 shadow-md shadow-red-200/50 dark:shadow-none"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-7.5 w-7.5 items-center justify-center rounded-md bg-white text-red-600 shadow-sm transition-colors group-hover:bg-red-600 group-hover:text-white dark:bg-red-950 dark:text-red-200">
                      <LogOut className="h-4 w-4" />
                    </span>
                    {t("Sign out")}
                  </span>
                </button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="icon"
                title={t("Sign out")}
                onClick={signOut}
                className="border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/35 dark:text-red-200"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

function MobileSidebar({ routes }: { routes: readonly AdminRoute[] }) {
  const router = useRouter();
  const { t } = useI18n();
  const open = useUiStore((state) => state.mobileSidebarOpen);
  const setOpen = useUiStore((state) => state.setMobileSidebarOpen);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const logout = useAuthStore((state) => state.logout);

  const signOut = async () => {
    if (refreshToken) {
      await authService.logout(refreshToken).catch(() => undefined);
    }

    logout();
    setOpen(false);
    router.replace("/login");
  };

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/55 p-3 backdrop-blur-sm lg:hidden"
      role="presentation"
    >
      <aside className="surface-panel h-full w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl bg-card">
        <div className="flex h-16 items-center justify-between border-b border-border/80 px-4">
          <BrandMark />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setOpen(false)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
        <SidebarNav routes={routes} />
        <div className="border-t border-border/70 p-3">
          <button
            type="button"
            onClick={signOut}
            className="group flex w-full cursor-pointer items-center justify-between rounded-lg border border-red-200 bg-red-50/80 px-3 py-2.5 text-left text-sm font-semibold text-red-700 transition-all hover:-translate-y-0.5 hover:bg-red-100 hover:shadow-sm dark:border-red-900/70 dark:bg-red-950/35 dark:text-red-200 dark:hover:bg-red-950/60"
          >
            <span className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-red-600 shadow-sm transition-colors group-hover:bg-red-600 group-hover:text-white dark:bg-red-950 dark:text-red-200">
                <LogOut className="h-4 w-4" />
              </span>
              {t("Sign out")}
            </span>
          </button>
        </div>
      </aside>
    </div>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const { t } = useI18n();
  const current = ADMIN_ROUTES.find((route) => route.href === pathname);

  return (
    <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-muted">
        <Command className="h-3.5 w-3.5 text-primary" />
      </span>
      <Link href="/dashboard" className="hover:text-foreground">
        {t("Dashboard")}
      </Link>
      {current && current.href !== "/dashboard" ? (
        <>
          <span className="mx-2 text-border">/</span>
          <span className="text-foreground">{t(current.label)}</span>
        </>
      ) : null}
    </div>
  );
}

function GlobalSearch({ routes }: { routes: readonly AdminRoute[] }) {
  const [query, setQuery] = useState("");
  const { t } = useI18n();
  const results = routes.filter((route) =>
    t(route.label).toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("Search modules...")}
        className="h-11 border-border/80 bg-card/90 pl-10 pr-16 shadow-sm"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground sm:block">
        Ctrl K
      </span>
      {query ? (
        <div className="surface-panel absolute left-0 right-0 top-12 z-30 rounded-lg bg-popover p-1.5 shadow-xl">
          {results.length > 0 ? (
            results.map((route) => (
              <Link
                key={route.href}
                href={route.href}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold hover:bg-muted/75"
                onClick={() => setQuery("")}
              >
                {(() => {
                  const Icon = routeIcons[route.label] ?? Boxes;
                  return <Icon className="h-4 w-4 text-primary" />;
                })()}
                {t(route.label)}
              </Link>
            ))
          ) : (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              {t("No matching modules")}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function TopBar({ routes }: { routes: readonly AdminRoute[] }) {
  const user = useAuthStore((state) => state.user);
  const { t } = useI18n();
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen,
  );
  const overviewQuery = useSettingsOverview();
  const pendingReviews =
    overviewQuery.data?.reviews.filter((review) => review.status === "pending").length ?? 0;
  const unreadNotifications = overviewQuery.data
    ? overviewQuery.data.notifications.filter((notification) => !notification.read).length + pendingReviews
    : 0;

  return (
    <header className="top-0 z-20 px-3 pt-3 sm:px-5">
      <div className="surface-panel flex min-h-18 flex-col gap-3 rounded-xl bg-surface/90 px-3 py-3 backdrop-blur-xl sm:px-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label={t("Open navigation")}
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <Breadcrumbs />
            {user ? (
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {user.name} / {user.roleName}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          <GlobalSearch routes={routes} />
          <Dropdown
            label={
              <span className="relative flex h-9 w-9 items-center justify-center rounded-lg text-foreground">
                <Bell className="h-4 w-4" />
                <span
                  className={`absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-card px-1 text-[10px] font-bold ${
                    unreadNotifications > 0
                      ? "bg-amber-400 text-amber-950"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {unreadNotifications}
                </span>
              </span>
            }
          >
            {overviewQuery.isLoading ? (
              <div className="p-3">
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <div className="w-80 p-1">
                <div className="mb-2 rounded-lg bg-muted/45 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {t("Notifications")}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {unreadNotifications} {t("items need attention")}
                      </p>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                      <Bell className="h-5 w-5" />
                    </span>
                  </div>
                </div>
                <div className="grid gap-1.5">
                  {overviewQuery.data?.notifications
                    .filter((notification) => !notification.read)
                    .slice(0, 3)
                    .map((notification) => (
                      <Link
                        key={notification.id}
                        href="/notifications"
                        className="grid cursor-pointer grid-cols-[auto_1fr_auto] gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/65"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                          {notification.module === "inventory" ? (
                            <PackageSearch className="h-4 w-4" />
                          ) : (
                            <Bell className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{t(notification.title)}</p>
                          <p className="text-xs text-muted-foreground">{t(notification.message)}</p>
                        </div>
                        <AlertTriangle className="mt-2 h-4 w-4 text-amber-500" />
                      </Link>
                    ))}
                  {overviewQuery.data?.reviews
                    .filter((review) => review.status === "pending")
                    .map((review) => (
                      <Link
                        key={review.id}
                        href="/reviews"
                        className="grid cursor-pointer grid-cols-[auto_1fr_auto] gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/65"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200">
                          <Star className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">
                            {t("Review pending")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {review.productName}
                          </p>
                        </div>
                        <Badge tone="warning">{t("New")}</Badge>
                      </Link>
                    ))}
                </div>
                <div className="mt-2 rounded-lg border border-border/70 bg-card/70 p-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {t("Audit log sync is healthy")}
                  </span>
                </div>
              </div>
            )}
          </Dropdown>
        </div>
      </div>
    </header>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const permissions = useCurrentPermissions();
  const routes = useMemo(
    () =>
      ADMIN_ROUTES.filter((route) =>
        canAccess(permissions, route.module, route.action),
      ),
    [permissions],
  );

  return (
    <div className="app-background min-h-screen text-foreground">
      <div className="flex min-h-screen">
        <Sidebar routes={routes} />
        <MobileSidebar routes={routes} />
        <div className="min-w-0 flex-1">
          <TopBar routes={routes} />
          <main className="min-h-[calc(100vh-4rem)]">{children}</main>
        </div>
      </div>
    </div>
  );
}
