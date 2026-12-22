import type { AccountStatus, EntityId, User, UserActivity } from "@/types/domain";
import {
  MODULE_KEYS,
  PERMISSION_ACTIONS,
  type ModuleKey,
  type PermissionAction,
  type PermissionEffect,
  type PermissionMap,
  type PermissionOverride,
} from "@/types/permissions";

export type ApiUser = Partial<Omit<User, "customPermissions" | "activityHistory" | "effectivePermissions">> & {
  status?: AccountStatus;
  role?: {
    id?: EntityId;
    name?: string;
  };
  customPermissions?: unknown;
  activityHistory?: unknown;
  effectivePermissions?: unknown;
};

const moduleKeySet = new Set<string>(MODULE_KEYS);
const actionSet = new Set<string>(PERMISSION_ACTIONS);
const effectSet = new Set<string>(["allow", "deny"]);

function isModuleKey(value: unknown): value is ModuleKey {
  return typeof value === "string" && moduleKeySet.has(value);
}

function isPermissionAction(value: unknown): value is PermissionAction {
  return typeof value === "string" && actionSet.has(value);
}

function isPermissionEffect(value: unknown): value is PermissionEffect {
  return typeof value === "string" && effectSet.has(value);
}

export function normalizePermissionOverrides(value: unknown): PermissionOverride[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is PermissionOverride =>
        isModuleKey(item?.module) &&
        isPermissionAction(item?.action) &&
        isPermissionEffect(item?.effect),
    );
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  return Object.entries(value as Record<string, unknown>).flatMap(([module, permissions]) => {
    if (!isModuleKey(module) || !permissions || typeof permissions !== "object") {
      return [];
    }

    return Object.entries(permissions as Record<string, unknown>)
      .filter(([action, enabled]) => isPermissionAction(action) && typeof enabled === "boolean")
      .map(([action, enabled]) => ({
        module,
        action: action as PermissionAction,
        effect: enabled ? "allow" : "deny",
      }));
  });
}

/**
 * The API's combined permissions: `{ orders: { view: true } }` or action lists.
 * `manage` grants the whole module there, so it does here too. Undefined when
 * the API sent none, so callers can fall back to the role.
 */
export function normalizeEffectivePermissions(value: unknown): PermissionMap | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const source = value as Record<string, unknown>;
  return Object.fromEntries(
    MODULE_KEYS.map((module) => {
      const granted = source[module];
      const actions = Array.isArray(granted)
        ? granted.filter(isPermissionAction)
        : granted && typeof granted === "object"
          ? PERMISSION_ACTIONS.filter((action) => (granted as Record<string, unknown>)[action] === true)
          : [];
      return [module, actions.includes("manage") ? [...PERMISSION_ACTIONS] : actions];
    }),
  ) as PermissionMap;
}

function normalizeActivityHistory(value: unknown): UserActivity[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((activity, index) => ({
    id: activity?.id ?? `activity-${index}`,
    action: activity?.action ?? "",
    module: isModuleKey(activity?.module) ? activity.module : "dashboard",
    happenedAt: activity?.happenedAt ?? activity?.createdAt ?? new Date(0).toISOString(),
  }));
}

export function normalizeUser(user: ApiUser): User {
  return {
    id: user.id ?? user.email ?? crypto.randomUUID(),
    name: user.name ?? user.email ?? "Unknown user",
    email: user.email ?? "",
    avatarUrl: user.avatarUrl,
    roleId: user.roleId ?? user.role?.id ?? "",
    roleName: user.roleName ?? user.role?.name ?? "Intern",
    accountStatus: user.accountStatus ?? user.status ?? "active",
    lastLoginAt: user.lastLoginAt,
    customPermissions: normalizePermissionOverrides(user.customPermissions),
    effectivePermissions: normalizeEffectivePermissions(user.effectivePermissions),
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    activityHistory: normalizeActivityHistory(user.activityHistory),
    createdAt: user.createdAt ?? new Date(0).toISOString(),
    updatedAt: user.updatedAt ?? new Date(0).toISOString(),
  };
}
