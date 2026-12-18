import { describe, expect, it } from "vitest";
import { ROLE_PERMISSION_MATRIX } from "@/constants/permissions";
import { canAccess, countPermissions, resolveUserPermissions } from "@/lib/permissions";
import type { Role, User } from "@/types/domain";

const role: Role = {
  id: "role-manager",
  name: "Manager",
  description: "Manager",
  permissions: ROLE_PERMISSION_MATRIX.Manager,
  system: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const user: User = {
  id: "user-1",
  name: "Manager User",
  email: "manager@ag-market.com",
  roleId: role.id,
  roleName: role.name,
  accountStatus: "active",
  customPermissions: [
    { module: "orders", action: "approve", effect: "deny" },
    { module: "permissions", action: "manage", effect: "allow" },
  ],
  activityHistory: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("permission resolution", () => {
  it("combines role permissions with user allow and deny overrides", () => {
    const permissions = resolveUserPermissions(user, [role]);

    expect(canAccess(permissions, "orders", "approve")).toBe(false);
    expect(canAccess(permissions, "permissions", "manage")).toBe(true);
    expect(canAccess(permissions, "products", "export")).toBe(true);
  });

  it("counts effective actions across modules", () => {
    const permissions = resolveUserPermissions(user, [role]);

    expect(countPermissions(permissions)).toBeGreaterThan(0);
  });
});
