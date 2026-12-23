"use client";

import { MessageSquare } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { useStaffOptions } from "@/features/orders/hooks/use-orders";
import { SupportTicketDialog } from "@/features/support/components/support-ticket-dialog";
import { useSupportTickets } from "@/features/support/hooks/use-support";
import { useI18n } from "@/i18n/i18n-provider";
import { formatDateTime } from "@/lib/utils";
import type { SupportListRequest, SupportSortField } from "@/services/support-service";
import { useAuthStore } from "@/stores/auth-store";
import type { SupportTicket } from "@/types/domain";

export function SupportPage() {
  const { t } = useI18n();
  const router = useRouter();
  const linkedTicketId = useSearchParams().get("ticket");
  const [selectedId, setSelectedId] = useState<string | null>(linkedTicketId);
  const [request, setRequest] = useState<SupportListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    status: "open",
    assignedToId: "all",
    sort: { field: "updatedAt", direction: "desc" },
  });
  const ticketsQuery = useSupportTickets(request);
  const user = useAuthStore((state) => state.user);
  const staff = useStaffOptions(useCan("users", "view")).data;

  const columns = useMemo<readonly DataTableColumn<SupportTicket, SupportSortField>[]>(
    () => [
      {
        id: "subject",
        header: "Subject",
        cell: (ticket) => (
          <div>
            <p className="font-medium">{ticket.subject}</p>
            <p className="text-xs text-muted-foreground">{ticket.number}</p>
          </div>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        cell: (ticket) => (
          <div>
            <p>{ticket.customer.name}</p>
            <p className="text-xs text-muted-foreground">{ticket.customer.email}</p>
          </div>
        ),
      },
      { id: "status", header: "Status", sortable: "status", cell: (ticket) => <StatusBadge value={ticket.status} /> },
      {
        id: "assignee",
        header: "Assigned to",
        cell: (ticket) => {
          if (!ticket.assignedToId) {
            return "–";
          }
          return ticket.assignedToId === user?.id
            ? user.name
            : (staff?.find((member) => member.id === ticket.assignedToId)?.name ?? t("A colleague"));
        },
      },
      { id: "updated", header: "Updated", sortable: "updatedAt", cell: (ticket) => formatDateTime(ticket.updatedAt) },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (ticket) => (
          <Button type="button" variant="outline" size="sm" onClick={() => setSelectedId(ticket.id)}>
            <MessageSquare className="h-4 w-4" />
            Open conversation
          </Button>
        ),
      },
    ],
    [staff, t, user],
  );

  return (
    <RouteGuard module="support" action="view">
      <PageHeader title="Support" description="Questions from customers in the app. Replies reach them there and by email." />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel grid gap-3 rounded-2xl p-4 md:grid-cols-[minmax(220px,1fr)_minmax(220px,auto)_minmax(220px,auto)]">
          <Input
            placeholder="Search subjects, numbers, customers..."
            aria-label="Search subjects, numbers, customers..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            aria-label="Filter by status"
            value={request.status}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                status: event.target.value as SupportListRequest["status"],
                page: 1,
              }))
            }
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="waiting_customer">Waiting for the customer</option>
            <option value="closed">Closed</option>
          </Select>
          <Select
            aria-label="Filter by assignee"
            value={request.assignedToId}
            onChange={(event) => setRequest((current) => ({ ...current, assignedToId: event.target.value, page: 1 }))}
          >
            <option value="all">All assignees</option>
            {user ? <option value={user.id}>Assigned to me</option> : null}
            {(staff ?? [])
              .filter((member) => member.id !== user?.id)
              .map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
          </Select>
        </div>
        {ticketsQuery.isError ? <ErrorState error={ticketsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={ticketsQuery.data?.data ?? []}
            columns={columns}
            getRowId={(ticket) => ticket.id}
            isLoading={ticketsQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
            emptyDescription="Questions from customers appear here."
          />
          {ticketsQuery.data ? (
            <Pagination
              meta={ticketsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      {selectedId ? (
        <SupportTicketDialog
          key={selectedId}
          ticketId={selectedId}
          onClose={() => {
            setSelectedId(null);
            if (linkedTicketId) {
              router.replace("/support");
            }
          }}
        />
      ) : null}
    </RouteGuard>
  );
}
