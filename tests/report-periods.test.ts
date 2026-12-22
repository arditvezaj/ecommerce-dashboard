import { describe, expect, it } from "vitest";
import { reportPeriods } from "@/lib/report-periods";

describe("reportPeriods", () => {
  it("lists every day, both ends included", () => {
    expect(reportPeriods("2026-02-27", "2026-03-02", "day")).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
  });

  it("starts weeks on Monday, like the API", () => {
    // 2026-12-20 is a Sunday.
    expect(reportPeriods("2026-12-20", "2026-12-22", "week")).toEqual(["2026-12-14", "2026-12-21"]);
  });

  it("starts months on the first, also across years", () => {
    expect(reportPeriods("2026-11-30", "2027-01-05", "month")).toEqual(["2026-11-01", "2026-12-01", "2027-01-01"]);
  });
});
