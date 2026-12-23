"use client";

import { Eye, FileDown, MessageSquareWarning, Plus, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateRangeInputs } from "@/components/shared/date-range-inputs";
import { ErrorState } from "@/components/shared/error-state";
import { LinkButton } from "@/components/shared/link-button";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCurrentPermissions } from "@/features/auth/hooks/use-current-permissions";
import { OrderDetailDialog } from "@/features/orders/components/order-detail-dialog";
import {
  useOrderMutations,
  useOrders,
  useRefundRequestCount,
  useStaffOptions,
} from "@/features/orders/hooks/use-orders";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { dateRangeToIso, type DateRange } from "@/lib/date-range";
import { canReviewRefundRequests, getOrderContact, isDisputeOpen, isGuestOrder } from "@/lib/order-actions";
import { canAccess } from "@/lib/permissions";
import { cn, downloadCsvExport, formatDate } from "@/lib/utils";
import type {
  OrderListRequest,
  OrderSortField,
} from "@/services/orders-service";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";
import { useI18n } from "@/i18n/i18n-provider";
import type { Order, OrderStatus, PaymentStatus } from "@/types/domain";

const filterChipClassName =
  "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground";
const filterChipActiveClassName =
  "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90";

const orderStatusFilters: Array<{
  value: OrderStatus | "all";
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const paymentStatusFilters: Array<{ value: PaymentStatus | "all"; label: string }> = [
  { value: "all", label: "All payments" },
  { value: "pending", label: "Payment pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Payment failed" },
  { value: "partially_refunded", label: "Partially refunded" },
  { value: "refunded", label: "Refunded" },
];

export function OrdersPage() {
  const { t } = useI18n();
  const [request, setRequest] = useState<OrderListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    statuses: [],
    paymentStatus: "all",
    refundRequested: false,
    awaitingApproval: false,
    assignedToId: "all",
    source: "all",
    sort: { field: "createdAt", direction: "desc" },
  });
  const router = useRouter();
  // Other screens link to an order with /orders?order=<id>.
  const linkedOrderId = useSearchParams().get("order");
  const [selected, setSelected] = useState<{ id: string; preview?: Order } | null>(
    linkedOrderId ? { id: linkedOrderId } : null,
  );
  const closeDetail = () => {
    setSelected(null);
    if (linkedOrderId) {
      router.replace("/orders");
    }
  };
  const ordersQuery = useOrders(request);
  const mutations = useOrderMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const formatCurrency = useCurrencyFormatter();
  const [dates, setDates] = useState<DateRange>({ from: "", to: "" });
  const permissions = useCurrentPermissions();
  const currentUser = useAuthStore((state) => state.user);
  const staffQuery = useStaffOptions(canAccess(permissions, "users", "view"));

  const reviewsRefunds = canReviewRefundRequests(permissions);
  const refundRequestCountQuery = useRefundRequestCount(reviewsRefunds);
  const openRefundRequests = refundRequestCountQuery.data ?? 0;

  const columns = useMemo<readonly DataTableColumn<Order, OrderSortField>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        sortable: "orderNumber",
        cell: (order) => (
          <div className="space-y-1">
            <p className="font-medium">{order.orderNumber}</p>
            <p className="text-xs text-muted-foreground">
              {formatDate(order.createdAt)}
            </p>
            {order.refundRequest ? (
              <Badge tone="warning">Refund requested</Badge>
            ) : null}
            {order.awaitingApproval ? <Badge tone="warning">Awaiting approval</Badge> : null}
            {isDisputeOpen(order) ? <Badge tone="danger">Disputed</Badge> : null}
            {order.source === "staff" ? <Badge tone="info">Phone order</Badge> : null}
          </div>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        cell: (order) => {
          const contact = getOrderContact(order);
          return (
            <div>
              <p className="flex items-center gap-2">
                <span>{contact.name}</span>
                {isGuestOrder(order) ? <Badge>Guest</Badge> : null}
              </p>
              <p className="text-xs text-muted-foreground">{contact.email}</p>
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Status",
        sortable: "status",
        cell: (order) => <StatusBadge value={order.status} />,
      },
      {
        id: "payment",
        header: "Payment",
        sortable: "paymentStatus",
        cell: (order) => <StatusBadge value={order.paymentStatus} />,
      },
      {
        id: "assignee",
        header: "Assigned to",
        cell: (order) => order.assignedTo?.name ?? "–",
      },
      {
        id: "total",
        header: "Total",
        sortable: "total",
        cell: (order) => formatCurrency(order.total),
      },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (order) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelected({ id: order.id, preview: order })}
          >
            <Eye className="h-4 w-4" />
            Details
          </Button>
        ),
      },
    ],
    [formatCurrency],
  );

  const exportOrders = () => {
    mutations.exportOrders.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "orders.csv");
        pushToast({ tone: "success", title: "Orders exported" });
      },
    });
  };

  const selectedStatuses = request.statuses ?? [];
  const toggleStatusFilter = (status: OrderStatus | "all") => {
    setRequest((current) => {
      if (status === "all") {
        return { ...current, statuses: [], page: 1 };
      }

      const currentStatuses = current.statuses ?? [];
      const nextStatuses = currentStatuses.includes(status)
        ? currentStatuses.filter((currentStatus) => currentStatus !== status)
        : [...currentStatuses, status];

      return { ...current, statuses: nextStatuses, page: 1 };
    });
  };
  const setRefundRequestedFilter = (refundRequested: boolean) =>
    setRequest((current) => ({ ...current, refundRequested, page: 1 }));

  return (
    <RouteGuard module="orders" action="view">
      <PageHeader
        title="Order Management"
        description="Review order details, fulfilment, payment status, notes, timelines, refunds, and exports."
        actions={
          <div className="flex flex-wrap gap-2">
            <PermissionGate module="orders" action="create">
              <LinkButton href="/orders/new" variant="primary">
                <Plus className="h-4 w-4" />
                {t("Create order")}
              </LinkButton>
            </PermissionGate>
            {reviewsRefunds ? (
              <Button
                type="button"
                variant={request.refundRequested ? "default" : "outline"}
                aria-pressed={request.refundRequested}
                onClick={() => setRefundRequestedFilter(!request.refundRequested)}
              >
                <MessageSquareWarning className="h-4 w-4" />
                {t("Refund requests")}
                {openRefundRequests > 0 ? (
                  <span
                    className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning px-1.5 text-xs font-semibold text-white"
                    aria-label={`${openRefundRequests} ${t("open refund requests")}`}
                  >
                    {openRefundRequests}
                  </span>
                ) : null}
              </Button>
            ) : null}
            <PermissionGate module="orders" action="export">
              <Button
                type="button"
                variant="outline"
                onClick={exportOrders}
                disabled={mutations.exportOrders.isPending}
              >
                <FileDown className="h-4 w-4" />
                Export
              </Button>
            </PermissionGate>
          </div>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel rounded-2xl p-3">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search orders, customers, emails..."
                  value={request.search}
                  onChange={(event) =>
                    setRequest((current) => ({
                      ...current,
                      search: event.target.value,
                      page: 1,
                    }))
                  }
                />
              </div>
              <Select
                className="sm:w-auto sm:min-w-52 sm:shrink-0"
                aria-label="Filter orders by payment status"
                value={request.paymentStatus ?? "all"}
                onChange={(event) =>
                  setRequest((current) => ({
                    ...current,
                    paymentStatus: event.target.value as PaymentStatus | "all",
                    page: 1,
                  }))
                }
              >
                {paymentStatusFilters.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {t(filter.label)}
                  </option>
                ))}
              </Select>
            </div>
            <div
              className="flex flex-wrap gap-2"
              aria-label={t("Filter orders by status")}
            >
              {orderStatusFilters.map((statusFilter) => {
                const active =
                  statusFilter.value === "all"
                    ? selectedStatuses.length === 0
                    : selectedStatuses.includes(statusFilter.value);

                return (
                  <Button
                    key={statusFilter.value}
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-pressed={active}
                    onClick={() => toggleStatusFilter(statusFilter.value)}
                    className={cn(
                      "h-8 rounded-full border px-3 text-sm! capitalize",
                      active ? filterChipActiveClassName : filterChipClassName,
                    )}
                  >
                    {statusFilter.label}
                  </Button>
                );
              })}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={Boolean(request.refundRequested)}
                onClick={() => setRefundRequestedFilter(!request.refundRequested)}
                className={cn(
                  "h-8 rounded-full border px-3 text-sm!",
                  request.refundRequested ? filterChipActiveClassName : filterChipClassName,
                )}
              >
                Refund requested
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={Boolean(request.awaitingApproval)}
                onClick={() =>
                  setRequest((current) => ({ ...current, awaitingApproval: !current.awaitingApproval, page: 1 }))
                }
                className={cn(
                  "h-8 rounded-full border px-3 text-sm!",
                  request.awaitingApproval ? filterChipActiveClassName : filterChipClassName,
                )}
              >
                Awaiting approval
              </Button>
            </div>
          </div>
          <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 xl:grid-cols-4">
            <Select
              aria-label="Filter orders by assignee"
              value={request.assignedToId ?? "all"}
              onChange={(event) =>
                setRequest((current) => ({ ...current, assignedToId: event.target.value, page: 1 }))
              }
            >
              <option value="all">Anyone</option>
              {currentUser ? <option value={currentUser.id}>Assigned to me</option> : null}
              {staffQuery.data
                ?.filter((member) => member.id !== currentUser?.id)
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
            </Select>
            <Select
              aria-label="Filter orders by source"
              value={request.source ?? "all"}
              onChange={(event) =>
                setRequest((current) => ({
                  ...current,
                  source: event.target.value as OrderListRequest["source"],
                  page: 1,
                }))
              }
            >
              <option value="all">All sources</option>
              <option value="store">Shop</option>
              <option value="staff">Phone orders</option>
            </Select>
            <DateRangeInputs
              from={dates.from}
              to={dates.to}
              onChange={(next) => {
                setDates(next);
                setRequest((current) => ({ ...current, ...dateRangeToIso(next), page: 1 }));
              }}
            />
          </div>
        </div>
        {ordersQuery.isError ? <ErrorState error={ordersQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={ordersQuery.data?.data ?? []}
            columns={columns}
            getRowId={(order) => order.id}
            isLoading={ordersQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) =>
              setRequest((current) => ({ ...current, sort, page: 1 }))
            }
          />
          {ordersQuery.data ? (
            <Pagination
              meta={ordersQuery.data.meta}
              onPageChange={(page) =>
                setRequest((current) => ({ ...current, page }))
              }
            />
          ) : null}
        </div>
      </div>
      {selected ? (
        <OrderDetailDialog key={selected.id} orderId={selected.id} preview={selected.preview} onClose={closeDetail} />
      ) : null}
    </RouteGuard>
  );
}
