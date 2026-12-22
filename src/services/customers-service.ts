import {
  buildListQuery,
  listQueryBody,
  requestCsvExport,
  requestJson,
} from "@/services/api-client";
import type { CsvExportResponse, PaginatedResponse } from "@/types/api";
import type { AccountStatus, Customer, CustomerDetail, CustomerPoints, EntityId } from "@/types/domain";

export type CustomerSortField =
  | "name"
  | "email"
  | "accountStatus"
  | "orderCount"
  | "lastLoginAt"
  | "createdAt";

export type CustomerListRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: CustomerSortField; direction: "asc" | "desc" };
  accountStatus?: AccountStatus | "all";
};

export type UpdateCustomerInput = {
  name: string;
  phone?: string;
};

export const customersService = {
  async list(request: CustomerListRequest): Promise<PaginatedResponse<Customer>> {
    return requestJson<PaginatedResponse<Customer>>({
      path: "/customers",
      query: buildListQuery(request),
    });
  },

  async detail(customerId: EntityId): Promise<CustomerDetail> {
    return requestJson<CustomerDetail>({
      path: `/customers/${encodeURIComponent(customerId)}`,
    });
  },

  async update(customerId: EntityId, input: UpdateCustomerInput): Promise<Customer> {
    return requestJson<Customer, UpdateCustomerInput>({
      method: "PATCH",
      path: `/customers/${encodeURIComponent(customerId)}`,
      body: input,
    });
  },

  async setAccountStatus(customerId: EntityId, accountStatus: AccountStatus): Promise<Customer> {
    return requestJson<Customer, { accountStatus: AccountStatus }>({
      method: "PATCH",
      path: `/customers/${encodeURIComponent(customerId)}/status`,
      body: { accountStatus },
    });
  },

  async points(customerId: EntityId): Promise<CustomerPoints> {
    return requestJson<CustomerPoints>({ path: `/customers/${encodeURIComponent(customerId)}/points` });
  },

  /** Adds points, or takes them away when negative. */
  async adjustPoints(customerId: EntityId, input: { points: number; note: string }): Promise<CustomerPoints> {
    return requestJson<CustomerPoints, { points: number; note: string }>({
      method: "POST",
      path: `/customers/${encodeURIComponent(customerId)}/points`,
      body: input,
    });
  },

  async exportCsv(request: CustomerListRequest): Promise<CsvExportResponse> {
    return requestCsvExport("/customers/export", listQueryBody(request));
  },
};
