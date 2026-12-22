import { describe, expect, it } from "vitest";
import { routeTrail } from "@/constants/routes";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { taxRuleFormSchema } from "@/schemas/platform-settings";
import { platformListQuery } from "@/services/settings-service";

describe("platform settings", () => {
  it("accepts percentage tax rates without a region", () => {
    const rule = { name: "Hungary standard VAT", region: "", country: "HU", taxClass: "standard", rate: 27, active: true };

    expect(taxRuleFormSchema.safeParse(rule).success).toBe(true);
    expect(taxRuleFormSchema.safeParse({ ...rule, rate: 101 }).success).toBe(false);
    expect(formatPercent(rule.rate)).toBe("27%");
  });

  it("sends the status filter as a boolean", () => {
    const request = { page: 1, pageSize: 10 };

    expect(platformListQuery({ ...request, active: "inactive" }).active).toBe(false);
    expect(platformListQuery({ ...request, active: "active" }).active).toBe(true);
    expect(platformListQuery({ ...request, active: "all" }).active).toBeUndefined();
  });

  it("keeps cents in prices", () => {
    expect(formatCurrency(4.99, "EUR")).toBe("€4.99");
    expect(formatCurrency(15, "EUR")).toBe("€15");
  });

  it("nests settings pages under settings", () => {
    expect(routeTrail("/settings/taxes").map((route) => route.href)).toEqual(["/settings", "/settings/taxes"]);
  });
});
