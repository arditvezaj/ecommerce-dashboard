import { buildListQuery, requestJson } from "@/services/api-client";
import { normalizeUser, type ApiUser } from "@/services/user-normalizer";
import type { PaginatedResponse } from "@/types/api";
import type { AccountStatus, EntityId, User } from "@/types/domain";
import type { PermissionOverride } from "@/types/permissions";

export type UserSortField = "name" | "email" | "roleName" | "accountStatus" | "lastLoginAt";

export type UserListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: UserSortField; direction: "asc" | "desc" };
  roleId?: EntityId | "all";
  accountStatus?: AccountStatus | "all";
};

export type UpsertUserInput = Pick<User, "name" | "email" | "roleId" | "accountStatus">;
export type UpdateProfileInput = Pick<User, "name" | "email"> & {
  avatarUrl?: string;
};

function normalizeUserPage(response: PaginatedResponse<ApiUser>): PaginatedResponse<User> {
  return {
    ...response,
    data: response.data.map(normalizeUser),
  };
}

export const usersService = {
  async list(request: UserListRequest): Promise<PaginatedResponse<User>> {
    const response = await requestJson<PaginatedResponse<ApiUser>>({
      path: "/users",
      query: buildListQuery(request),
    });

    return normalizeUserPage(response);
  },

  /** One staff member (users:view), e.g. to name who asked for a refund. */
  async detail(userId: EntityId): Promise<User> {
    const response = await requestJson<ApiUser>({
      path: `/users/${encodeURIComponent(userId)}`,
    });

    return normalizeUser(response);
  },

  async create(input: UpsertUserInput): Promise<User> {
    const user = await requestJson<ApiUser, UpsertUserInput>({
      method: "POST",
      path: "/users",
      body: input,
    });

    return normalizeUser(user);
  },

  async update(userId: EntityId, input: UpsertUserInput): Promise<User> {
    const user = await requestJson<ApiUser, UpsertUserInput>({
      method: "PATCH",
      path: `/users/${encodeURIComponent(userId)}`,
      body: input,
    });

    return normalizeUser(user);
  },

  async updateProfile(_userId: EntityId, input: UpdateProfileInput): Promise<User> {
    const user = await requestJson<ApiUser, UpdateProfileInput>({
      method: "PATCH",
      path: "/profile",
      body: input,
    });

    return normalizeUser(user);
  },

  async setAccountStatus(userId: EntityId, accountStatus: AccountStatus): Promise<User> {
    const user = await requestJson<ApiUser, { accountStatus: AccountStatus }>({
      method: "PATCH",
      path: `/users/${encodeURIComponent(userId)}/status`,
      body: { accountStatus },
    });

    return normalizeUser(user);
  },

  /** Turns two-factor off for someone who lost their phone and recovery codes (users:manage). */
  async resetTwoFactor(userId: EntityId): Promise<void> {
    await requestJson<unknown>({
      method: "POST",
      path: `/users/${encodeURIComponent(userId)}/reset-2fa`,
    });
  },

  async updateOverrides(
    userId: EntityId,
    customPermissions: readonly PermissionOverride[],
  ): Promise<User> {
    const user = await requestJson<ApiUser, { customPermissions: readonly PermissionOverride[] }>({
      method: "PATCH",
      path: `/users/${encodeURIComponent(userId)}/permission-overrides`,
      body: { customPermissions },
    });

    return normalizeUser(user);
  },
};
