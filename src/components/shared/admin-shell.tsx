"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Boxes,
  ChartColumn,
  ChevronRight,
  CheckCircle2,
  ClipboardList,
  Contact,
  FileText,
  FolderTree,
  Gift,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  Package,
  PackageSearch,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Sun,
  TicketPercent,
  Undo2,
  UserRound,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Dropdown } from "@/components/ui/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROUTES, routeTrail, type AdminRoute } from "@/constants/routes";
import { canAccess } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth-service";
import { useCan, useCurrentPermissions, usePermissionsReady } from "@/features/auth/hooks/use-current-permissions";
import { useSettingsOverview } from "@/features/settings/hooks/use-settings-overview";
import { useAppSettings } from "@/features/settings/hooks/use-app-settings";
import { useI18n } from "@/i18n/i18n-provider";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

const routeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  Overview: LayoutDashboard,
  Products: Package,
  Categories: FolderTree,
  Inventory: Warehouse,
  Orders: ClipboardList,
  Returns: Undo2,
  Deals: TicketPercent,
  "Gift cards": Gift,
  Reviews: Star,
  Reports: ChartColumn,
  Profile: UserRound,
  Customers: Contact,
  Support: LifeBuoy,
  Users,
  Permissions: ShieldCheck,
  Content: FileText,
  Notifications: Bell,
  "Audit Logs": History,
  Settings,
};

const navGroups = ["Operations", "People", "Platform"] as const;

function useSignOut(onDone?: () => void) {
  const router = useRouter();
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const logout = useAuthStore((state) => state.logout);

  return async () => {
    if (refreshToken) {
      await authService.logout(refreshToken).catch(() => undefined);
    }
    logout();
    onDone?.();
    router.replace("/login");
  };
}

function userInitials(name?: string) {
  return (
    name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AC"
  );
}

function UserAvatar({ className }: { className?: string }) {
  const user = useAuthStore((state) => state.user);
  return user?.avatarUrl ? (
    <span className={cn("shrink-0 overflow-hidden rounded-full bg-muted", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
    </span>
  ) : (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--green-2),var(--green-1))] text-xs font-semibold text-white",
        className,
      )}
    >
      {userInitials(user?.name)}
    </span>
  );
}

function BrandMark({ collapsed = false }: { collapsed?: boolean }) {
  const { t } = useI18n();
  const { storeName, storeLogoUrl } = useAppSettings();
  // Until settings arrive we don't know which logo to show; rendering the
  // fallback first makes it flash before the store's own logo replaces it.
  const canViewSettings = useCan("settings", "view");
  const permissionsReady = usePermissionsReady();
  const overviewPending = useSettingsOverview().isPending;
  const settingsPending = !permissionsReady || (canViewSettings && overviewPending);
  const brandName = storeName.trim() || "AG Market";

  return (
    <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
      <span
        className={cn(
          "relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl",
          // Blend into the sidebar while loading so no white tile flashes.
          !settingsPending &&
            "bg-white shadow-[0_0_0_3px_color-mix(in_srgb,var(--sidebar-primary)_25%,transparent)]",
        )}
      >
        {settingsPending ? null : storeLogoUrl ? (
          // Uploaded logos can live on any host, so skip next/image's domain allow-list.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={storeLogoUrl} alt={brandName} className="h-full w-full object-cover" />
        ) : (
          <Image
            src="/brand/app-icon.png"
            alt="AG Market"
            fill
            sizes="32px"
            className="object-cover"
            priority
          />
        )}
      </span>
      {!collapsed ? (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold text-sidebar-foreground">{brandName}</span>
          <span className="block truncate text-xs text-sidebar-muted">
            {t("Commerce operations")}
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function SidebarNav({
  routes,
  collapsed = false,
}: {
  routes: readonly AdminRoute[];
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const setMobileSidebarOpen = useUiStore((state) => state.setMobileSidebarOpen);

  return (
    <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {navGroups.map((group) => {
        const groupRoutes = routes.filter((route) => route.group === group);
        if (groupRoutes.length === 0) {
          return null;
        }

        return (
          <div key={group} className="space-y-0.5">
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden />
            ) : (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted/80">
                {t(group)}
              </p>
            )}
            {groupRoutes.map((route) => {
              const Icon = routeIcons[route.label] ?? Boxes;
              const active =
                pathname === route.href || pathname.startsWith(`${route.href}/`);
              return (
                <Link
                  key={route.href}
                  href={route.href}
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? t(route.label) : undefined}
                  className={cn(
                    "group relative flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors",
                    active
                      ? "bg-sidebar-accent font-medium text-sidebar-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--sidebar-primary)_18%,transparent)]"
                      : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                    collapsed && "justify-center px-0",
                  )}
                >
                  {active && !collapsed ? (
                    <span
                      className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary"
                      aria-hidden
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-sidebar-primary" : "text-sidebar-muted group-hover:text-sidebar-foreground",
                    )}
                  />
                  {!collapsed ? <span className="truncate">{t(route.label)}</span> : null}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ collapsed = false, onSignedOut }: { collapsed?: boolean; onSignedOut?: () => void }) {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const signOut = useSignOut(onSignedOut);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2 border-t border-sidebar-border p-3">
        <Link href="/profile" title={user?.name ?? t("Account")}>
          <UserAvatar className="h-8 w-8" />
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title={t("Sign out")}
          aria-label={t("Sign out")}
          onClick={signOut}
          className="h-8 w-8 text-sidebar-muted hover:bg-white/10 hover:text-[#ffb4a9]"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="flex items-center gap-2.5 rounded-xl bg-sidebar-accent/60 px-2 py-2">
        <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-2.5">
          <UserAvatar className="h-8 w-8" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-medium text-sidebar-foreground">
              {user?.name ?? t("Account")}
            </span>
            <span className="block truncate text-xs text-sidebar-muted">
              {user?.roleName ? t(user.roleName) : t("Signed in")}
            </span>
          </span>
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title={t("Sign out")}
          aria-label={t("Sign out")}
          onClick={signOut}
          className="h-8 w-8 text-sidebar-muted hover:bg-white/10 hover:text-[#ffb4a9]"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function Sidebar({ routes }: { routes: readonly AdminRoute[] }) {
  const { t } = useI18n();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const setCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  return (
    <aside
      className={cn(
        "sidebar-surface sticky top-0 hidden h-screen shrink-0 flex-col text-sidebar-foreground transition-[width] duration-200 lg:flex",
        collapsed ? "w-18" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center border-b border-sidebar-border px-4",
          collapsed ? "justify-center px-0" : "justify-between gap-2",
        )}
      >
        {!collapsed ? <BrandMark /> : null}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
          title={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
          className="h-8 w-8 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>
      <SidebarNav routes={routes} collapsed={collapsed} />
      <SidebarFooter collapsed={collapsed} />
    </aside>
  );
}

function MobileSidebar({ routes }: { routes: readonly AdminRoute[] }) {
  const { t } = useI18n();
  const open = useUiStore((state) => state.mobileSidebarOpen);
  const setOpen = useUiStore((state) => state.setMobileSidebarOpen);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
      role="presentation"
      onClick={() => setOpen(false)}
    >
      <aside
        className="sidebar-surface flex h-full w-72 max-w-[85vw] flex-col text-sidebar-foreground shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <BrandMark />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
            aria-label={t("Close")}
            onClick={() => setOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <SidebarNav routes={routes} />
        <SidebarFooter onSignedOut={() => setOpen(false)} />
      </aside>
    </div>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const { t } = useI18n();
  const trail = routeTrail(pathname).filter((route) => route.href !== "/dashboard");

  return (
    <nav aria-label={t("Breadcrumb")} className="flex min-w-0 items-center gap-1.5 text-sm">
      <Link
        href="/dashboard"
        className="truncate text-muted-foreground transition-colors hover:text-foreground"
      >
        {t("Dashboard")}
      </Link>
      {trail.map((route, index) => (
        <Fragment key={route.href}>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
          {index < trail.length - 1 ? (
            <Link
              href={route.href}
              className="truncate text-muted-foreground transition-colors hover:text-foreground"
            >
              {t(route.label)}
            </Link>
          ) : (
            <span className="truncate font-medium text-foreground">{t(route.label)}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

function GlobalSearch({ routes }: { routes: readonly AdminRoute[] }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useI18n();
  const results = routes.filter((route) =>
    t(route.label).toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape" && document.activeElement === inputRef.current) {
        setQuery("");
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("Search modules...")}
        className="h-9 border-border bg-muted/50 pl-9 pr-14 hover:bg-muted/70 focus:bg-card"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted-foreground sm:block">
        Ctrl K
      </kbd>
      {query ? (
        <div className="absolute left-0 right-0 top-11 z-30 rounded-xl border border-border bg-popover p-1.5 shadow-lg">
          {results.length > 0 ? (
            results.map((route) => {
              const Icon = routeIcons[route.label] ?? Boxes;
              return (
                <Link
                  key={route.href}
                  href={route.href}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-muted"
                  onClick={() => setQuery("")}
                >
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  {t(route.label)}
                </Link>
              );
            })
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

function ThemeToggle() {
  const { t } = useI18n();
  const theme = useUiStore((state) => state.theme);
  const setTheme = useUiStore((state) => state.setTheme);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => setIsDark(root.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [theme]);

  const label = isDark ? t("Switch to light mode") : t("Switch to dark mode");

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="h-9 w-9 text-muted-foreground hover:text-foreground"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

function NotificationsMenu({ routes }: { routes: readonly AdminRoute[] }) {
  const { t } = useI18n();
  // Open the page of the notification's module when the user can access it.
  const hrefForModule = (module: string) =>
    (module !== "dashboard" && routes.find((route) => route.module === module)?.href) ||
    "/notifications";
  const reviewsHref = routes.some((route) => route.href === "/reviews") ? "/reviews" : "/notifications";
  const overviewQuery = useSettingsOverview();
  const pendingReviews =
    overviewQuery.data?.reviews.filter((review) => review.status === "pending") ?? [];
  const unread =
    overviewQuery.data?.notifications.filter((notification) => !notification.read) ?? [];
  const count = overviewQuery.data ? unread.length + pendingReviews.length : 0;

  return (
    <Dropdown
      iconTrigger
      ariaLabel={t("Notifications")}
      label={
        <span className="relative flex">
          <Bell className="h-4 w-4" />
          {count > 0 ? (
            <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-warning ring-2 ring-background" />
          ) : null}
        </span>
      }
    >
      {overviewQuery.isLoading ? (
        <div className="w-80 p-3">
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="w-80">
          <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-2">
            <p className="text-sm font-semibold">{t("Notifications")}</p>
            <span className="text-xs text-muted-foreground">
              {count} {t("items need attention")}
            </span>
          </div>
          <div className="grid gap-0.5">
            {unread.slice(0, 3).map((notification) => (
              <Link
                key={notification.id}
                href={hrefForModule(notification.module)}
                className="grid grid-cols-[auto_1fr] gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  {notification.module === "inventory" ? (
                    <PackageSearch className="h-4 w-4" />
                  ) : (
                    <Bell className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{t(notification.title)}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {t(notification.message)}
                  </p>
                </div>
              </Link>
            ))}
            {pendingReviews.slice(0, 3).map((review) => (
              <Link
                key={review.id}
                href={reviewsHref}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Star className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{t("Review pending")}</p>
                  <p className="truncate text-xs text-muted-foreground">{review.productName}</p>
                </div>
                <Badge tone="warning">{t("New")}</Badge>
              </Link>
            ))}
            {count === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                {t("No records found")}
              </p>
            ) : null}
          </div>
          {routes.some((route) => route.href === "/notifications") ? (
            <Link
              href="/notifications"
              className="mt-1 block rounded-lg px-3 py-2 text-center text-sm font-medium text-primary transition-colors hover:bg-muted"
            >
              {t("View all")}
            </Link>
          ) : null}
          <div className="mt-1 border-t border-border px-3 py-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              {t("Audit log sync is healthy")}
            </span>
          </div>
        </div>
      )}
    </Dropdown>
  );
}

function TopBar({ routes }: { routes: readonly AdminRoute[] }) {
  const { t } = useI18n();
  const setMobileSidebarOpen = useUiStore((state) => state.setMobileSidebarOpen);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-8">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 lg:hidden"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label={t("Open navigation")}
        >
          <Menu className="h-4 w-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <Breadcrumbs />
        </div>
        <div className="hidden sm:block">
          <GlobalSearch routes={routes} />
        </div>
        <div className="flex items-center gap-0.5">
          <ThemeToggle />
          <NotificationsMenu routes={routes} />
        </div>
      </div>
      <div className="px-4 pb-3 sm:hidden">
        <GlobalSearch routes={routes} />
      </div>
    </header>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const permissions = useCurrentPermissions();
  const routes = useMemo(
    () =>
      ADMIN_ROUTES.filter((route) => canAccess(permissions, route.module, route.action)),
    [permissions],
  );

  return (
    <div className="app-background min-h-screen text-foreground">
      <div className="flex min-h-screen">
        <Sidebar routes={routes} />
        <MobileSidebar routes={routes} />
        <div className="min-w-0 flex-1">
          <TopBar routes={routes} />
          <main className="min-h-[calc(100vh-4rem)] pb-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
