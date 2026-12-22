"use client";

import { useMemo } from "react";
import { canAccess, createEmptyPermissionMap, isAdministratorUser, resolveUserPermissions } from "@/lib/permissions";
import { useAuthStore } from "@/stores/auth-store";
import { MODULE_KEYS, PERMISSION_ACTIONS, type ModuleKey, type PermissionAction } from "@/types/permissions";
import type { User } from "@/types/domain";
import { useRoles } from "@/features/roles/hooks/use-roles";

const administratorPermissions = MODULE_KEYS.reduce((accumulator, moduleKey) => {
  accumulator[moduleKey] = [...PERMISSION_ACTIONS];
  return accumulator;
}, createEmptyPermissionMap());

/** Not before the stored session is loaded, either. */
const needsRoles = (user: User | null) => user !== null && !user.effectivePermissions;

/**
 * What the signed-in user may do. The API sends it resolved (role plus
 * overrides) as `effectivePermissions`; the role list is only read for sessions
 * stored before it was sent.
 */
export function useCurrentPermissions() {
  const user = useAuthStore((state) => state.user);
  const rolesQuery = useRoles(needsRoles(user));

  return useMemo(() => {
    if (user?.effectivePermissions) {
      return user.effectivePermissions;
    }
    if (isAdministratorUser(user)) {
      return administratorPermissions;
    }
    if (!user) {
      return createEmptyPermissionMap();
    }
    if (rolesQuery.data) {
      return resolveUserPermissions(user, rolesQuery.data);
    }
    // A 403 arrives as an empty list (see useRoles); any other failure falls back
    // to the built-in matrix for the role name plus the per-user overrides.
    return rolesQuery.isError ? resolveUserPermissions(user, []) : createEmptyPermissionMap();
  }, [rolesQuery.data, rolesQuery.isError, user]);
}

/** False while the role list is still loading, so guards don't flash "no access". */
export function usePermissionsReady() {
  const user = useAuthStore((state) => state.user);
  const rolesQuery = useRoles(needsRoles(user));
  return Boolean(user?.effectivePermissions) || isAdministratorUser(user) || Boolean(rolesQuery.data) || rolesQuery.isError;
}

export function useCan(module: ModuleKey, action: PermissionAction) {
  const permissions = useCurrentPermissions();
  return canAccess(permissions, module, action);
}
