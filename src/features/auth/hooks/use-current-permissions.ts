"use client";

import { useMemo } from "react";
import { canAccess, createEmptyPermissionMap, isAdministratorUser, resolveUserPermissions } from "@/lib/permissions";
import { useAuthStore } from "@/stores/auth-store";
import { MODULE_KEYS, PERMISSION_ACTIONS, type ModuleKey, type PermissionAction } from "@/types/permissions";
import { useRoles } from "@/features/roles/hooks/use-roles";

const administratorPermissions = MODULE_KEYS.reduce((accumulator, moduleKey) => {
  accumulator[moduleKey] = [...PERMISSION_ACTIONS];
  return accumulator;
}, createEmptyPermissionMap());

export function useCurrentPermissions() {
  const user = useAuthStore((state) => state.user);
  const rolesQuery = useRoles();

  return useMemo(() => {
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
  const rolesQuery = useRoles();
  return isAdministratorUser(user) || Boolean(rolesQuery.data) || rolesQuery.isError;
}

export function useCan(module: ModuleKey, action: PermissionAction) {
  const permissions = useCurrentPermissions();
  return canAccess(permissions, module, action);
}
