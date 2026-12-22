import { describe, expect, it } from "vitest";
import { ROLE_PERMISSION_MATRIX } from "@/constants/permissions";
import { canAccess, countPermissions, normalizePermissionMap, resolveUserPermissions } from "@/lib/permissions";
import { MODULE_KEYS } from "@/types/permissions";
import { roleFormSchema } from "@/schemas/role";
import { normalizeEffectivePermissions } from "@/services/user-normalizer";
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

  it("treats manage as access to the whole module, like the API", () => {
    const permissions = resolveUserPermissions(user, [role]);

    expect(canAccess(permissions, "permissions", "update")).toBe(true);
  });

  it("reads the API's effective permissions", () => {
    const permissions = normalizeEffectivePermissions({
      orders: { view: true, update: false },
      reports: { manage: true },
      unknownModule: { view: true },
    });

    expect(permissions?.orders).toEqual(["view"]);
    expect(canAccess(permissions, "reports", "export")).toBe(true);
    expect(canAccess(permissions, "support", "view")).toBe(false);
    expect(Object.keys(permissions ?? {})).toEqual([...MODULE_KEYS]);
    expect(normalizeEffectivePermissions(undefined)).toBeUndefined();
  });

  it("keeps reports, support and content when a role is loaded and saved", () => {
    const loaded = normalizePermissionMap({ reports: ["view"], support: ["view", "update"], content: ["create"] });
    const saved = roleFormSchema.parse({ name: "Support", description: "Answers customers", permissions: loaded });

    expect(saved.permissions.reports).toEqual(["view"]);
    expect(saved.permissions.support).toEqual(["view", "update"]);
    expect(saved.permissions.content).toEqual(["create"]);
  });
});
