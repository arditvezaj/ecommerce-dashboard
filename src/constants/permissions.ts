import {
  MODULE_KEYS,
  PERMISSION_ACTIONS,
  type ModuleKey,
  type PermissionAction,
  type PermissionMap,
} from "@/types/permissions";
import type { RoleName } from "@/types/domain";

const emptyPermissions = (): PermissionMap =>
  MODULE_KEYS.reduce((accumulator, module) => {
    accumulator[module] = [];
    return accumulator;
  }, {} as Record<ModuleKey, PermissionAction[]>);

const withPermissions = (
  entries: Partial<Record<ModuleKey, readonly PermissionAction[]>>,
): PermissionMap => {
  const permissions = emptyPermissions();

  for (const [module, actions] of Object.entries(entries) as Array<
    [ModuleKey, readonly PermissionAction[]]
  >) {
    permissions[module] = [...actions];
  }

  return permissions;
};

const allActions = [...PERMISSION_ACTIONS];

export const ROLE_PERMISSION_MATRIX: Record<RoleName, PermissionMap> = {
  // Mirrors the backend's INTERN_PERMISSIONS: read-only staff.
  Intern: withPermissions({
    profile: ["view", "update"],
    products: ["view"],
    inventory: ["view"],
    orders: ["view"],
    notifications: ["view", "update"],
  }),
  Worker: withPermissions({
    dashboard: ["view"],
    profile: ["view"],
    products: ["view", "update"],
    categories: ["view"],
    inventory: ["view", "update"],
    orders: ["view", "update"],
    reviews: ["view", "approve"],
    notifications: ["view", "update"],
    auditLogs: ["view"],
    support: ["view", "update"],
  }),
  Manager: withPermissions({
    dashboard: ["view", "export"],
    profile: ["view", "update"],
    products: ["view", "create", "update", "delete", "export"],
    categories: ["view", "create", "update", "delete", "export"],
    inventory: ["view", "create", "update", "export", "approve"],
    orders: ["view", "create", "update", "approve", "export"],
    users: ["view", "create", "update", "export"],
    roles: ["view"],
    permissions: ["view"],
    coupons: ["view", "create", "update", "delete", "approve", "export"],
    taxes: ["view", "create", "update", "delete"],
    shipping: ["view", "create", "update", "delete"],
    payments: ["view", "update"],
    reviews: ["view", "update", "approve", "delete"],
    notifications: ["view", "create", "update", "delete"],
    auditLogs: ["view", "export"],
    settings: ["view", "update"],
    reports: ["view", "export"],
    support: ["view", "create", "update"],
    content: ["view", "create", "update"],
  }),
  Administrator: withPermissions(
    MODULE_KEYS.reduce((accumulator, module) => {
      accumulator[module] = allActions;
      return accumulator;
    }, {} as Record<ModuleKey, readonly PermissionAction[]>),
  ),
};

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  Intern: "Read-only staff: can look up orders, products, and stock. Extra permissions are granted per user.",
  Worker: "Operations staff for inventory, fulfilment, and day-to-day order handling.",
  Manager: "Team lead with approval, export, and cross-module management access.",
  Administrator: "Full platform access, including roles, permission overrides, and settings.",
};
