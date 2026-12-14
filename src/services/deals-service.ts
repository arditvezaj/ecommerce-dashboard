import {
  asBulkActionResult,
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { BulkActionResult, CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { Coupon, EntityId } from "@/types/domain";

export type DealSortField = "name" | "code" | "type" | "value" | "active" | "usageCount" | "updatedAt";

export type DealListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: DealSortField; direction: "asc" | "desc" };
  active?: "all" | "active" | "inactive";
  type?: Coupon["type"] | "all";
};

export type UpsertDealInput = Omit<Coupon, "id" | "createdAt" | "updatedAt" | "usageCount"> & {
  usageCount?: number;
};

const dealRequestBody = (input: UpsertDealInput): UpsertDealInput => ({
  ...input,
  code: input.code.trim().toUpperCase(),
});

export const dealsService = {
  async list(request: DealListRequest): Promise<PaginatedResponse<Coupon>> {
    return requestJson<PaginatedResponse<Coupon>>({
      path: "/deals",
      query: buildListQuery(request),
    });
  },

  async create(input: UpsertDealInput): Promise<Coupon> {
    return requestJson<Coupon, UpsertDealInput>({
      method: "POST",
      path: "/deals",
      body: dealRequestBody(input),
    });
  },

  async update(dealId: EntityId, input: UpsertDealInput): Promise<Coupon> {
    return requestJson<Coupon, UpsertDealInput>({
      method: "PATCH",
      path: `/deals/${encodeURIComponent(dealId)}`,
      body: dealRequestBody(input),
    });
  },

  async delete(dealId: EntityId): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/deals/${encodeURIComponent(dealId)}`,
    });

    return asBulkActionResult(response, [dealId]);
  },

  async bulkDelete(dealIds: readonly EntityId[]): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult, { dealIds: readonly EntityId[] }>({
      method: "POST",
      path: "/deals/bulk-delete",
      body: { dealIds },
    });

    return asBulkActionResult(response, dealIds);
  },

  async bulkSetActive(dealIds: readonly EntityId[], active: boolean): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult, { dealIds: readonly EntityId[]; active: boolean }>({
      method: "POST",
      path: "/deals/bulk-active",
      body: { dealIds, active },
    });

    return asBulkActionResult(response, dealIds);
  },

  async exportCsv(request: DealListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/deals/export", listQueryBody(request));
  },
};
