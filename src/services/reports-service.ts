import { requestCsvExport, requestJson } from "@/services/api-client";
import type { CsvExportResponse } from "@/types/api";
import type { EntityId } from "@/types/domain";

export type ReportName = "sales" | "profit" | "tax" | "coupons" | "inventory";
export type ReportGroup = "day" | "week" | "month";

/** First and last day, both included (YYYY-MM-DD in UTC). The stock report ignores them. */
export type ReportRequest = { from?: string; to?: string; groupBy?: ReportGroup };

type SalesFigures = {
  orders: number;
  goods: number;
  discounts: number;
  shipping: number;
  tax: number;
  gross: number;
  refunds: number;
  net: number;
};

type ProfitFigures = { units: number; revenue: number; cost: number; profit: number; revenueWithoutCost: number };

type InventoryFigures = {
  items: number;
  units: number;
  costValue: number;
  retailValue: number;
  unitsWithoutCost: number;
};

/** One row of each report. */
export type ReportRows = {
  sales: SalesFigures & { period: string };
  profit: ProfitFigures & {
    productId: EntityId | null;
    name: string;
    sku: string;
    /** Percent of the revenue whose cost is known. */
    margin: number | null;
  };
  tax: { rate: number; orders: number; taxable: number; tax: number };
  coupons: { code: string; name: string; orders: number; discount: number; revenue: number };
  inventory: InventoryFigures & { warehouseId: EntityId; warehouse: string };
};

export type ReportTotals = {
  sales: SalesFigures & { averageOrder: number };
  profit: ProfitFigures;
  tax: { taxable: number; tax: number };
  coupons: { orders: number; discount: number; revenue: number };
  inventory: InventoryFigures;
};

export type Report<TName extends ReportName> = {
  from?: string;
  to?: string;
  /** Stock report only: the moment it was counted. */
  asOf?: string;
  data: Array<ReportRows[TName]>;
  totals: ReportTotals[TName];
};

/** Empty dates are left out, so the API uses its default (the last 30 days). */
const reportQuery = (name: ReportName, request: ReportRequest) =>
  name === "inventory"
    ? {}
    : {
        from: request.from || undefined,
        to: request.to || undefined,
        groupBy: name === "sales" ? request.groupBy : undefined,
      };

export const reportsService = {
  async get<TName extends ReportName>(name: TName, request: ReportRequest): Promise<Report<TName>> {
    return requestJson<Report<TName>>({ path: `/reports/${name}`, query: reportQuery(name, request) });
  },

  async exportCsv(name: ReportName, request: ReportRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/reports/export", { report: name, ...reportQuery(name, request) });
  },
};
