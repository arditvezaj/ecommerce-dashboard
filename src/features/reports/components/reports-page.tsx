"use client";

import { FileDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ChartLegend, RevenueAreaChart } from "@/components/shared/charts";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateRangeInputs } from "@/components/shared/date-range-inputs";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip } from "@/components/shared/section-panel";
import { useReport, useReportExport } from "@/features/reports/hooks/use-reports";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { useI18n } from "@/i18n/i18n-provider";
import { reportPeriods } from "@/lib/report-periods";
import { downloadCsvExport, formatDateTime, formatNumber } from "@/lib/utils";
import type {
  Report,
  ReportGroup,
  ReportName,
  ReportRequest,
  ReportRows,
  ReportTotals,
} from "@/services/reports-service";
import { useToastStore } from "@/stores/toast-store";

const PAGE_SIZE = 25;
const DAY_MS = 86_400_000;

type Format = "text" | "count" | "money" | "percent";
type Figure<TRow> = { key: keyof TRow & string; label: string; format: Format };
type Definition<TName extends ReportName> = {
  label: string;
  hint: string;
  columns: ReadonlyArray<Figure<ReportRows[TName]>>;
  totals: ReadonlyArray<Figure<ReportTotals[TName]>>;
};

const definitions: { [TName in ReportName]: Definition<TName> } = {
  sales: {
    label: "Sales",
    hint: "Paid orders by the day they were placed. Net is what is left after refunds.",
    columns: [
      { key: "period", label: "Period", format: "text" },
      { key: "orders", label: "Orders", format: "count" },
      { key: "goods", label: "Goods", format: "money" },
      { key: "discounts", label: "Discounts", format: "money" },
      { key: "shipping", label: "Delivery", format: "money" },
      { key: "tax", label: "Tax", format: "money" },
      { key: "gross", label: "Gross", format: "money" },
      { key: "refunds", label: "Refunds", format: "money" },
      { key: "net", label: "Net", format: "money" },
    ],
    totals: [
      { key: "orders", label: "Orders", format: "count" },
      { key: "averageOrder", label: "Average order", format: "money" },
      { key: "goods", label: "Goods", format: "money" },
      { key: "discounts", label: "Discounts", format: "money" },
      { key: "shipping", label: "Delivery", format: "money" },
      { key: "tax", label: "Tax", format: "money" },
      { key: "gross", label: "Gross", format: "money" },
      { key: "refunds", label: "Refunds", format: "money" },
      { key: "net", label: "Net", format: "money" },
    ],
  },
  profit: {
    label: "Profit",
    hint: "Revenue without tax minus cost. Items sold without a known cost are left out of the profit and shown apart.",
    columns: [
      { key: "name", label: "Product", format: "text" },
      { key: "sku", label: "SKU", format: "text" },
      { key: "units", label: "Units", format: "count" },
      { key: "revenue", label: "Revenue", format: "money" },
      { key: "cost", label: "Cost", format: "money" },
      { key: "profit", label: "Profit", format: "money" },
      { key: "margin", label: "Margin", format: "percent" },
      { key: "revenueWithoutCost", label: "Revenue without cost", format: "money" },
    ],
    totals: [
      { key: "units", label: "Units", format: "count" },
      { key: "revenue", label: "Revenue", format: "money" },
      { key: "cost", label: "Cost", format: "money" },
      { key: "profit", label: "Profit", format: "money" },
      { key: "revenueWithoutCost", label: "Revenue without cost", format: "money" },
    ],
  },
  tax: {
    label: "Tax",
    hint: "Tax collected on goods per rate, after refunded items.",
    columns: [
      { key: "rate", label: "Rate", format: "percent" },
      { key: "orders", label: "Orders", format: "count" },
      { key: "taxable", label: "Taxable amount", format: "money" },
      { key: "tax", label: "Tax", format: "money" },
    ],
    totals: [
      { key: "taxable", label: "Taxable amount", format: "money" },
      { key: "tax", label: "Tax", format: "money" },
    ],
  },
  coupons: {
    label: "Coupons",
    hint: "What each code gave away, and what its orders brought in.",
    columns: [
      { key: "code", label: "Code", format: "text" },
      { key: "name", label: "Name", format: "text" },
      { key: "orders", label: "Orders", format: "count" },
      { key: "discount", label: "Discount", format: "money" },
      { key: "revenue", label: "Revenue", format: "money" },
    ],
    totals: [
      { key: "orders", label: "Orders", format: "count" },
      { key: "discount", label: "Discount", format: "money" },
      { key: "revenue", label: "Revenue", format: "money" },
    ],
  },
  inventory: {
    label: "Inventory value",
    hint: "What the stock is worth right now, at cost and at selling price.",
    columns: [
      { key: "warehouse", label: "Warehouse", format: "text" },
      { key: "items", label: "Items", format: "count" },
      { key: "units", label: "Units", format: "count" },
      { key: "costValue", label: "Value at cost", format: "money" },
      { key: "retailValue", label: "Value at selling price", format: "money" },
      { key: "unitsWithoutCost", label: "Units without cost", format: "count" },
    ],
    totals: [
      { key: "items", label: "Items", format: "count" },
      { key: "units", label: "Units", format: "count" },
      { key: "costValue", label: "Value at cost", format: "money" },
      { key: "retailValue", label: "Value at selling price", format: "money" },
      { key: "unitsWithoutCost", label: "Units without cost", format: "count" },
    ],
  },
};

const reportNames = Object.keys(definitions) as ReportName[];

function useFigureFormatter() {
  const formatCurrency = useCurrencyFormatter();
  return (value: unknown, format: Format) => {
    if (value === null || value === undefined || value === "") {
      return "–";
    }
    if (format === "money") {
      return formatCurrency(Number(value));
    }
    if (format === "percent") {
      return `${Number(value)}%`;
    }
    return format === "count" ? formatNumber(Number(value)) : String(value);
  };
}

function SalesChart({ report, groupBy }: { report: Report<"sales">; groupBy: ReportGroup }) {
  if (!report.from || !report.to || report.data.length === 0) {
    return null;
  }

  const rows = new Map(report.data.map((row) => [row.period, row]));
  const points = reportPeriods(report.from, report.to, groupBy).map((period) => ({
    label: groupBy === "month" ? period.slice(0, 7) : period.slice(5),
    revenue: rows.get(period)?.net ?? 0,
    orders: rows.get(period)?.orders ?? 0,
  }));

  return (
    <div className="surface-panel space-y-3 rounded-2xl p-4">
      <div className="flex justify-end">
        <ChartLegend />
      </div>
      <RevenueAreaChart data={points} />
    </div>
  );
}

function ReportView<TName extends ReportName>({ name, request }: { name: TName; request: ReportRequest }) {
  const { t } = useI18n();
  const reportQuery = useReport(name, request);
  const format = useFigureFormatter();
  const [page, setPage] = useState(1);
  const definition: Definition<TName> = definitions[name];
  const report = reportQuery.data;
  const rows = (report?.data ?? []).map((row, index) => ({ id: String(index), row }));
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

  const columns: DataTableColumn<(typeof rows)[number], string>[] = definition.columns.map((column) => ({
    id: column.key,
    header: column.label,
    className: column.format === "text" ? undefined : "text-right tabular-nums",
    cell: ({ row }) => format(row[column.key], column.format),
  }));

  if (reportQuery.isError) {
    return <ErrorState error={reportQuery.error} />;
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {t(definition.hint)}
        {report?.asOf ? ` ${t("As of")} ${formatDateTime(report.asOf)}.` : null}
      </p>
      {report ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {definition.totals.map((total) => (
            <MetricChip
              key={total.key}
              label={total.label}
              value={format(report.totals[total.key], total.format)}
              tone="teal"
            />
          ))}
        </div>
      ) : null}
      {report && name === "sales" ? (
        <SalesChart report={report as unknown as Report<"sales">} groupBy={request.groupBy ?? "day"} />
      ) : null}
      <div className="surface-panel overflow-hidden rounded-2xl">
        <DataTable
          items={rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          columns={columns}
          getRowId={(row) => row.id}
          isLoading={reportQuery.isLoading}
          emptyDescription="Nothing in this period."
        />
        {totalPages > 1 ? (
          <Pagination
            meta={{ page, pageSize: PAGE_SIZE, totalItems: rows.length, totalPages }}
            onPageChange={setPage}
          />
        ) : null}
      </div>
    </>
  );
}

export function ReportsPage() {
  const [name, setName] = useState<ReportName>("sales");
  // The API counts whole days in UTC, so the default does too.
  const [range, setRange] = useState(() => ({
    from: new Date(Date.now() - 29 * DAY_MS).toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10),
  }));
  const [groupBy, setGroupBy] = useState<ReportGroup>("day");
  const exportReport = useReportExport();
  const pushToast = useToastStore((state) => state.pushToast);
  const request: ReportRequest = { ...range, groupBy };

  return (
    <RouteGuard module="reports" action="view">
      <PageHeader
        title="Reports"
        description="Sales, profit, tax, coupons and what the stock is worth."
        actions={
          <PermissionGate module="reports" action="export">
            <Button
              type="button"
              variant="outline"
              disabled={exportReport.isPending}
              onClick={() =>
                exportReport.mutate(
                  { name, request },
                  {
                    onSuccess: (file) => {
                      downloadCsvExport(file, `report-${name}.csv`);
                      pushToast({ tone: "success", title: "Report exported" });
                    },
                  },
                )
              }
            >
              <FileDown className="h-4 w-4" />
              {exportReport.isPending ? "Exporting..." : "Export CSV"}
            </Button>
          </PermissionGate>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="flex flex-wrap gap-2">
          {reportNames.map((item) => (
            <Button
              key={item}
              type="button"
              variant={name === item ? "default" : "outline"}
              aria-pressed={name === item}
              onClick={() => setName(item)}
            >
              {definitions[item].label}
            </Button>
          ))}
        </div>
        {name === "inventory" ? null : (
          <div className="surface-panel flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <DateRangeInputs {...range} onChange={setRange} />
            {name === "sales" ? (
              <Select
                aria-label="Group by"
                className="w-44"
                value={groupBy}
                onChange={(event) => setGroupBy(event.target.value as ReportGroup)}
              >
                <option value="day">Per day</option>
                <option value="week">Per week</option>
                <option value="month">Per month</option>
              </Select>
            ) : null}
          </div>
        )}
        <ReportView key={`${name}:${range.from}:${range.to}:${groupBy}`} name={name} request={request} />
      </div>
    </RouteGuard>
  );
}
