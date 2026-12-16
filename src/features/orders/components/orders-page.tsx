"use client";

import {
  ClipboardCheck,
  Eye,
  FileDown,
  MapPin,
  NotebookText,
  PackageCheck,
  ReceiptText,
  Search,
  UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import {
  MetricChip,
  SectionPanel,
  VisualRow,
} from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { OrderStatusForm } from "@/features/orders/components/order-status-form";
import {
  useOrderDetail,
  useOrderMutations,
  useOrders,
} from "@/features/orders/hooks/use-orders";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import {
  cn,
  downloadCsvExport,
  formatDate,
  formatDateTime,
} from "@/lib/utils";
import type {
  OrderListRequest,
  OrderSortField,
} from "@/services/orders-service";
import { useToastStore } from "@/stores/toast-store";
import { useI18n } from "@/i18n/i18n-provider";
import type { Order, OrderStatus } from "@/types/domain";

const orderStatusFilters: Array<{
  value: OrderStatus | "all";
  label: string;
  className: string;
  activeClassName: string;
}> = [
  {
    value: "all",
    label: "All",
    className:
      "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground",
    activeClassName:
      "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  },
  {
    value: "pending",
    label: "Pending",
    className:
      "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground",
    activeClassName:
      "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  },
  {
    value: "delivered",
    label: "Delivered",
    className:
      "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground",
    activeClassName:
      "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    className:
      "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground",
    activeClassName:
      "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  },
  {
    value: "refunded",
    label: "Refunded",
    className:
      "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground",
    activeClassName:
      "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  },
];

export function OrdersPage() {
  const { t } = useI18n();
  const [request, setRequest] = useState<OrderListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    statuses: [],
    sort: { field: "createdAt", direction: "desc" },
  });
  const [selectedOrderPreview, setSelectedOrder] = useState<Order | undefined>();
  const [confirmAction, setConfirmAction] = useState<
    "cancel" | "refund" | null
  >(null);
  const ordersQuery = useOrders(request);
  const orderDetailQuery = useOrderDetail(selectedOrderPreview?.id);
  const selectedOrder = orderDetailQuery.data ?? selectedOrderPreview;
  const mutations = useOrderMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const formatCurrency = useCurrencyFormatter();

  const columns = useMemo<readonly DataTableColumn<Order, OrderSortField>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        sortable: "orderNumber",
        cell: (order) => (
          <div>
            <p className="font-medium">{order.orderNumber}</p>
            <p className="text-xs text-muted-foreground">
              {formatDate(order.createdAt)}
            </p>
          </div>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        cell: (order) => (
          <div>
            <p>{order.customer.name}</p>
            <p className="text-xs text-muted-foreground">
              {order.customer.email}
            </p>
          </div>
        ),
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
            onClick={() => setSelectedOrder(order)}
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

  const runConfirmAction = () => {
    if (!selectedOrder || !confirmAction) {
      return;
    }

    const mutation =
      confirmAction === "cancel"
        ? mutations.cancelOrder
        : mutations.refundOrder;
    mutation.mutate(selectedOrder.id, {
      onSuccess: (order) => {
        setSelectedOrder(order);
        setConfirmAction(null);
        pushToast({
          tone: "success",
          title:
            confirmAction === "cancel" ? "Order cancelled" : "Order refunded",
        });
      },
    });
  };

  return (
    <RouteGuard module="orders" action="view">
      <PageHeader
        title="Order Management"
        description="Review order details, fulfilment, payment status, notes, timelines, refunds, and exports."
        actions={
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
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel rounded-2xl p-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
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
                      active
                        ? statusFilter.activeClassName
                        : statusFilter.className,
                    )}
                  >
                    {statusFilter.label}
                  </Button>
                );
              })}
            </div>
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
      <Dialog
        open={Boolean(selectedOrder)}
        title={selectedOrder?.orderNumber ?? "Order"}
        description="Order detail, invoice summary, fulfilment state, timeline, and internal notes."
        onClose={() => setSelectedOrder(undefined)}
        className="max-w-5xl"
      >
        {orderDetailQuery.isError ? <ErrorState error={orderDetailQuery.error} /> : null}
        {selectedOrder ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
            <div className="space-y-5">
              <SectionPanel
                title="Invoice"
                description="Line items, tax, discount, shipping, and order total."
                icon={ReceiptText}
                tone="teal"
                action={
                  <div className="hidden gap-2 sm:grid sm:grid-cols-2">
                    <MetricChip
                      label="Items"
                      value={String(selectedOrder.items.length)}
                      tone="teal"
                    />
                    <MetricChip
                      label="Total"
                      value={formatCurrency(selectedOrder.total)}
                      tone="indigo"
                    />
                  </div>
                }
              >
                <div className="grid gap-3 p-4">
                  {selectedOrder.items.map((item) => (
                    <VisualRow
                      key={item.id}
                      icon={PackageCheck}
                      tone="teal"
                      title={item.productName}
                      description={`${item.sku} x ${item.quantity}`}
                      meta={
                        <span className="font-semibold">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </span>
                      }
                    />
                  ))}
                </div>
                <div className="grid gap-2 border-t border-border/70 p-4 text-sm sm:grid-cols-2">
                  <MetricChip
                    label="Subtotal"
                    value={formatCurrency(selectedOrder.subtotal)}
                    tone="teal"
                  />
                  <MetricChip
                    label="Tax"
                    value={formatCurrency(selectedOrder.taxTotal)}
                    tone="amber"
                  />
                  <MetricChip
                    label="Shipping"
                    value={formatCurrency(selectedOrder.shippingTotal)}
                    tone="sky"
                  />
                  <MetricChip
                    label="Discount"
                    value={`-${formatCurrency(selectedOrder.discountTotal)}`}
                    tone="rose"
                  />
                </div>
              </SectionPanel>
              <SectionPanel
                title="Timeline"
                description="Customer-visible and internal order state changes."
                icon={ClipboardCheck}
                tone="indigo"
              >
                <div className="grid gap-3 p-4">
                  {selectedOrder.timeline.map((event) => (
                    <VisualRow
                      key={event.id}
                      icon={ClipboardCheck}
                      tone="indigo"
                      title={t(event.label)}
                      description={event.description ? t(event.description) : undefined}
                      meta={
                        <span className="text-xs font-medium text-muted-foreground">
                          {formatDateTime(event.happenedAt)}
                        </span>
                      }
                    />
                  ))}
                </div>
              </SectionPanel>
            </div>
            <aside className="space-y-4">
              <SectionPanel title="Customer" icon={UserRound} tone="sky">
                <div className="grid gap-3 p-4">
                  <VisualRow
                    icon={UserRound}
                    tone="sky"
                    title={selectedOrder.customer.name}
                    description={selectedOrder.customer.email}
                  />
                  <VisualRow
                    icon={MapPin}
                    tone="amber"
                    title={selectedOrder.shippingAddress.name}
                    description={`${selectedOrder.shippingAddress.line1}, ${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.region} ${selectedOrder.shippingAddress.postalCode}`}
                  />
                </div>
              </SectionPanel>
              <SectionPanel title="State" icon={PackageCheck} tone="teal">
                <div className="flex flex-wrap gap-2 p-4">
                  <StatusBadge value={selectedOrder.status} />
                  <StatusBadge value={selectedOrder.paymentStatus} />
                  <StatusBadge value={selectedOrder.fulfillmentStatus} />
                </div>
              </SectionPanel>
              <SectionPanel
                title="Internal notes"
                icon={NotebookText}
                tone="rose"
              >
                <div className="p-4">
                  <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
                    {selectedOrder.internalNotes || "No notes."}
                  </p>
                </div>
              </SectionPanel>
              <PermissionGate module="orders" action="update">
                <SectionPanel
                  title="Status update"
                  icon={ClipboardCheck}
                  tone="indigo"
                >
                  <div className="p-4">
                    <OrderStatusForm
                      defaultStatus={selectedOrder.status}
                      pending={mutations.updateStatus.isPending}
                      onSubmit={async (values) => {
                        const order = await mutations.updateStatus.mutateAsync({
                          orderId: selectedOrder.id,
                          status: values.status,
                          internalNotes: values.internalNotes,
                        });
                        setSelectedOrder(order);
                        pushToast({ tone: "success", title: "Order updated" });
                      }}
                    />
                  </div>
                </SectionPanel>
              </PermissionGate>
              <PermissionGate module="orders" action="approve">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmAction("cancel")}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setConfirmAction("refund")}
                  >
                    Refund
                  </Button>
                </div>
              </PermissionGate>
            </aside>
          </div>
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction === "refund" ? "Refund order" : "Cancel order"}
        description="This action updates the order state and is enforced by backend authorization."
        confirmLabel={confirmAction === "refund" ? "Refund" : "Cancel order"}
        destructive
        pending={
          mutations.cancelOrder.isPending || mutations.refundOrder.isPending
        }
        onConfirm={runConfirmAction}
        onClose={() => setConfirmAction(null)}
      />
    </RouteGuard>
  );
}
