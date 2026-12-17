import type { ModuleKey, PermissionAction } from "@/types/permissions";

export type AdminRoute = {
  label: string;
  href: string;
  module: ModuleKey;
  action: PermissionAction;
  group: "Operations" | "People" | "Platform";
};

export const ADMIN_ROUTES: AdminRoute[] = [
  { label: "Overview", href: "/dashboard", module: "dashboard", action: "view", group: "Operations" },
  { label: "Products", href: "/products", module: "products", action: "view", group: "Operations" },
  { label: "Categories", href: "/categories", module: "categories", action: "view", group: "Operations" },
  { label: "Inventory", href: "/inventory", module: "inventory", action: "view", group: "Operations" },
  { label: "Orders", href: "/orders", module: "orders", action: "view", group: "Operations" },
  { label: "Deals", href: "/deals", module: "coupons", action: "view", group: "Operations" },
  { label: "Reviews", href: "/reviews", module: "reviews", action: "view", group: "Operations" },
  { label: "Profile", href: "/profile", module: "profile", action: "view", group: "People" },
  { label: "Customers", href: "/customers", module: "users", action: "view", group: "People" },
  { label: "Users", href: "/users", module: "users", action: "view", group: "People" },
  { label: "Permissions", href: "/permissions", module: "permissions", action: "view", group: "People" },
  { label: "Notifications", href: "/notifications", module: "notifications", action: "view", group: "Platform" },
  { label: "Audit Logs", href: "/audit-logs", module: "auditLogs", action: "view", group: "Platform" },
  { label: "Settings", href: "/settings", module: "settings", action: "view", group: "Platform" },
];

/** Pages opened from settings; they are not listed in the sidebar. */
const SETTINGS_ROUTES: AdminRoute[] = [
  { label: "Taxes", href: "/settings/taxes", module: "taxes", action: "view", group: "Platform" },
  { label: "Transport methods", href: "/settings/shipping", module: "shipping", action: "view", group: "Platform" },
  { label: "Payment methods", href: "/settings/payments", module: "payments", action: "view", group: "Platform" },
];

/** The routes leading to a path, outermost first. */
export function routeTrail(pathname: string): AdminRoute[] {
  return [...ADMIN_ROUTES, ...SETTINGS_ROUTES].filter(
    (route) => pathname === route.href || pathname.startsWith(`${route.href}/`),
  );
}
