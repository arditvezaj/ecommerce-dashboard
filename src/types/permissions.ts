export const PERMISSION_ACTIONS = [
  "view",
  "create",
  "update",
  "delete",
  "approve",
  "export",
  "manage",
] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const MODULE_KEYS = [
  "dashboard",
  "products",
  "categories",
  "inventory",
  "orders",
  "users",
  "profile",
  "roles",
  "permissions",
  "coupons",
  "taxes",
  "shipping",
  "payments",
  "reviews",
  "notifications",
  "auditLogs",
  "settings",
  "reports",
  "support",
  "content",
] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];

export type PermissionEffect = "allow" | "deny";

export type PermissionMap = Record<ModuleKey, PermissionAction[]>;

export type PermissionOverride = {
  module: ModuleKey;
  action: PermissionAction;
  effect: PermissionEffect;
};

export type PermissionRequirement = {
  module: ModuleKey;
  action: PermissionAction;
};

export const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: "Dashboard",
  products: "Products",
  categories: "Categories",
  inventory: "Inventory",
  orders: "Orders",
  users: "Users",
  profile: "Profile",
  roles: "Roles",
  permissions: "Permissions",
  coupons: "Deals",
  taxes: "Taxes",
  shipping: "Shipping",
  payments: "Payments",
  reviews: "Reviews",
  notifications: "Notifications",
  auditLogs: "Audit logs",
  settings: "Settings",
  reports: "Reports",
  support: "Support",
  content: "Content",
};
