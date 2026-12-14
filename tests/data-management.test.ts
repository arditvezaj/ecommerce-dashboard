import { describe, expect, it } from "vitest";
import { applyListRequest } from "@/services/mock-utils";

type Row = {
  id: string;
  name: string;
  stock: number;
};

const rows: Row[] = [
  { id: "1", name: "Gearbox", stock: 8 },
  { id: "2", name: "Motor", stock: 2 },
  { id: "3", name: "Hop Unit", stock: 20 },
  { id: "4", name: "Rail", stock: 12 },
];

describe("applyListRequest", () => {
  it("filters, sorts, and paginates list data consistently", () => {
    const result = applyListRequest(
      rows,
      {
        page: 1,
        pageSize: 2,
        search: "o",
        sort: { field: "stock", direction: "asc" },
      },
      (row) => [row.name],
      (row, field: "name" | "stock") => row[field],
    );

    expect(result.meta.totalItems).toBe(3);
    expect(result.data.map((row) => row.name)).toEqual(["Motor", "Gearbox"]);
  });
});
