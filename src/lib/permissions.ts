import { ROLE_PERMISSION_MATRIX } from "@/constants/permissions";
import { normalizePermissionOverrides } from "@/services/user-normalizer";
import type { Role, User } from "@/types/domain";
import {
  PERMISSION_ACTIONS,
  MODULE_KEYS,
  type ModuleKey,
  type PermissionAction,
  type PermissionMap,
  type PermissionOverride,
  type PermissionRequirement,
} from "@/types/permissions";

export function createEmptyPermissionMap(): PermissionMap {
  return MODULE_KEYS.reduce((accumulator, moduleKey) => {
    accumulator[moduleKey] = [];
    return accumulator;
  }, {} as Record<ModuleKey, PermissionAction[]>);
}

export function uniqueActions(actions: readonly PermissionAction[]) {
  return Array.from(new Set(actions));
}

const roleAliases = {
  admin: "Administrator",
  administrator: "Administrator",
  manager: "Manager",
  worker: "Worker",
  intern: "Intern",
  user: "Intern",
} as const;

type MatrixRoleName = keyof typeof ROLE_PERMISSION_MATRIX;

function clonePermissionMap(permissionMap: PermissionMap): PermissionMap {
  return MODULE_KEYS.reduce((accumulator, moduleKey) => {
    accumulator[moduleKey] = [...(permissionMap[moduleKey] ?? [])];
    return accumulator;
  }, {} as PermissionMap);
}

function allPermissions(): PermissionMap {
  return MODULE_KEYS.reduce((accumulator, moduleKey) => {
    accumulator[moduleKey] = [...PERMISSION_ACTIONS];
    return accumulator;
  }, {} as PermissionMap);
}

function normalizeRoleName(value: string | undefined): MatrixRoleName | undefined {
  const key = value?.trim().toLowerCase() as keyof typeof roleAliases | undefined;
  return key ? roleAliases[key] : undefined;
}

export function normalizePermissionMap(permissionMap: Partial<PermissionMap> | undefined): PermissionMap {
  return MODULE_KEYS.reduce((accumulator, moduleKey) => {
    const actions = permissionMap?.[moduleKey];
    accumulator[moduleKey] = Array.isArray(actions) ? uniqueActions(actions) : [];
    return accumulator;
  }, {} as PermissionMap);
}

export function isAdministratorUser(user: Pick<User, "email" | "roleName"> | null | undefined) {
  return (
    normalizeRoleName(user?.roleName) === "Administrator" ||
    user?.email?.trim().toLowerCase() === "admin@ag-market.com"
  );
}

export function resolveUserPermissions(user: User, roles: readonly Role[]): PermissionMap {
  if (isAdministratorUser(user)) {
    return allPermissions();
  }

  const userRoleName = normalizeRoleName(user.roleName);
  const role = roles.find((item) => item.id === user.roleId) ??
    roles.find((item) => normalizeRoleName(item.name) === userRoleName);
  let resolved = userRoleName ? clonePermissionMap(ROLE_PERMISSION_MATRIX[userRoleName]) : createEmptyPermissionMap();

  if (role) {
    resolved = normalizePermissionMap(role.permissions);
  }

  for (const override of normalizePermissionOverrides(user.customPermissions)) {
    resolved[override.module] = applyPermissionOverride(resolved[override.module], override);
  }

  return resolved;
}

export function applyPermissionOverride(
  currentActions: readonly PermissionAction[],
  override: PermissionOverride,
) {
  const next = new Set(currentActions);

  if (override.effect === "allow") {
    next.add(override.action);
  } else {
    next.delete(override.action);
  }

  return Array.from(next);
}

export function canAccess(
  permissionMap: PermissionMap | undefined,
  moduleKey: ModuleKey,
  action: PermissionAction,
) {
  // Like the API: `manage` covers the whole module.
  const actions = permissionMap?.[moduleKey];
  return Boolean(actions?.includes(action) || actions?.includes("manage"));
}

export function canAccessRequirement(
  permissionMap: PermissionMap | undefined,
  requirement: PermissionRequirement,
) {
  return canAccess(permissionMap, requirement.module, requirement.action);
}

export function countPermissions(permissionMap: PermissionMap) {
  const normalized = normalizePermissionMap(permissionMap);
  return MODULE_KEYS.reduce((total, moduleKey) => total + normalized[moduleKey].length, 0);
}
