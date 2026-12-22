import { buildListQuery, requestJson } from "@/services/api-client";
import type { PageRequest, PaginatedResponse } from "@/types/api";
import type { EntityId, ReturnRequest, ReturnStatus } from "@/types/domain";

export type ReturnSortField = "createdAt";

export type ReturnListRequest = PageRequest<ReturnSortField> & {
  status?: ReturnStatus | "all";
};

const returnAction = <TBody>(returnId: EntityId, action: string, body: TBody) =>
  requestJson<ReturnRequest, TBody>({
    method: "POST",
    path: `/returns/${encodeURIComponent(returnId)}/${action}`,
    body,
  });

export const returnsService = {
  async list(request: ReturnListRequest): Promise<PaginatedResponse<ReturnRequest>> {
    return requestJson<PaginatedResponse<ReturnRequest>>({
      path: "/returns",
      query: buildListQuery(request),
    });
  },

  async detail(returnId: EntityId): Promise<ReturnRequest> {
    return requestJson<ReturnRequest>({ path: `/returns/${encodeURIComponent(returnId)}` });
  },

  /** The note is shown to the customer: where to send the goods. */
  async approve(returnId: EntityId, note?: string): Promise<ReturnRequest> {
    return returnAction(returnId, "approve", { note: note || undefined });
  },

  /** The note is shown to the customer: why it was declined. */
  async reject(returnId: EntityId, note?: string): Promise<ReturnRequest> {
    return returnAction(returnId, "reject", { note: note || undefined });
  },

  /** The goods arrived; without `restock` they can't be sold again. */
  async receive(returnId: EntityId, restock: boolean): Promise<ReturnRequest> {
    return returnAction(returnId, "receive", { restock });
  },

  /** Without an amount the API refunds what was paid for the returned items. */
  async refund(
    returnId: EntityId,
    input: { amount?: number; includeShipping?: boolean },
  ): Promise<ReturnRequest> {
    return returnAction(returnId, "refund", input);
  },
};
