import { collectionData, requestJson } from "@/services/api-client";
import { normalizePermissionMap } from "@/lib/permissions";
import type { PaginatedResponse } from "@/types/api";
import type { EntityId, Role } from "@/types/domain";
import type { PermissionMap } from "@/types/permissions";

export type UpsertRoleInput = {
  name: string;
  description: string;
  permissions: PermissionMap;
};

type ApiRole = Partial<Role>;

function normalizeRole(role: ApiRole): Role {
  return {
    id: role.id ?? role.name ?? crypto.randomUUID(),
    name: role.name ?? "Role",
    description: role.description ?? "",
    permissions: normalizePermissionMap(role.permissions),
    system: Boolean(role.system),
    createdAt: role.createdAt ?? new Date(0).toISOString(),
    updatedAt: role.updatedAt ?? new Date(0).toISOString(),
  };
}

export const rolesService = {
  async list(): Promise<Role[]> {
    const response = await requestJson<PaginatedResponse<ApiRole> | ApiRole[]>({
      path: "/roles",
      query: {
        page: 1,
        pageSize: 100,
      },
    });

    return collectionData(response).map(normalizeRole);
  },

  async create(input: UpsertRoleInput): Promise<Role> {
    const role = await requestJson<ApiRole, UpsertRoleInput>({
      method: "POST",
      path: "/roles",
      body: input,
    });

    return normalizeRole(role);
  },

  async update(roleId: EntityId, input: UpsertRoleInput): Promise<Role> {
    const role = await requestJson<ApiRole, UpsertRoleInput>({
      method: "PATCH",
      path: `/roles/${encodeURIComponent(roleId)}`,
      body: input,
    });

    return normalizeRole(role);
  },

  async delete(roleId: EntityId): Promise<void> {
    await requestJson<void>({
      method: "DELETE",
      path: `/roles/${encodeURIComponent(roleId)}`,
    });
  },
};
