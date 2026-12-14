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
    if (!user || !rolesQuery.data) {
      return isAdministratorUser(user) ? administratorPermissions : createEmptyPermissionMap();
    }

    return resolveUserPermissions(user, rolesQuery.data);
  }, [rolesQuery.data, user]);
}

export function useCan(module: ModuleKey, action: PermissionAction) {
  const permissions = useCurrentPermissions();
  return canAccess(permissions, module, action);
}
