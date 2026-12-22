import { buildListQuery, requestJson } from "@/services/api-client";
import type { PageRequest, PaginatedResponse } from "@/types/api";
import type { EntityId, SupportTicket, SupportTicketDetail, SupportTicketStatus } from "@/types/domain";

export type SupportSortField = "updatedAt" | "createdAt" | "status";

export type SupportListRequest = PageRequest<SupportSortField> & {
  status?: SupportTicketStatus | "all";
  assignedToId?: EntityId | "all";
};

export type UpdateTicketInput = {
  status?: SupportTicketStatus;
  /** Null unassigns. */
  assignedToId?: EntityId | null;
};

const ticketPath = (id: EntityId, action = "") => `/support/tickets/${encodeURIComponent(id)}${action}`;

export const supportService = {
  async list(request: SupportListRequest): Promise<PaginatedResponse<SupportTicket>> {
    return requestJson<PaginatedResponse<SupportTicket>>({ path: "/support/tickets", query: buildListQuery(request) });
  },

  async detail(id: EntityId): Promise<SupportTicketDetail> {
    return requestJson<SupportTicketDetail>({ path: ticketPath(id) });
  },

  /** The customer is told, and the ticket waits for the customer. */
  async reply(id: EntityId, message: string): Promise<SupportTicketDetail> {
    return requestJson<SupportTicketDetail, { message: string }>({
      method: "POST",
      path: ticketPath(id, "/messages"),
      body: { message },
    });
  },

  async update(id: EntityId, input: UpdateTicketInput): Promise<SupportTicketDetail> {
    return requestJson<SupportTicketDetail, UpdateTicketInput>({ method: "PATCH", path: ticketPath(id), body: input });
  },
};
