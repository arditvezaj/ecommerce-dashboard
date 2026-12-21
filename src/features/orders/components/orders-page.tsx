"use client";

import {
  ClipboardCheck,
  Eye,
  FileDown,
  Mail,
  MapPin,
  MessageSquareWarning,
  NotebookText,
  PackageCheck,
  Phone,
  ReceiptText,
  Search,
  UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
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
import { useCurrentPermissions } from "@/features/auth/hooks/use-current-permissions";
import {
  PaymentPanel,
  RefundRequestPanel,
} from "@/features/orders/components/order-detail-panels";
import { OrderStatusForm } from "@/features/orders/components/order-status-form";
import {
  DeclineRefundRequestDialog,
  RequestRefundDialog,
} from "@/features/orders/components/refund-request-dialogs";
import {
  useOrderDetail,
  useOrderMutations,
  useOrders,
  usePaymentMethodLookup,
  useRefundRequestCount,
  useStaffMember,
} from "@/features/orders/hooks/use-orders";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import {
  canReviewRefundRequests,
  getOrderActions,
  getOrderContact,
  isCardPaidOrder,
  isGuestOrder,
  timelineLabel,
} from "@/lib/order-actions";
import { canAccess } from "@/lib/permissions";
import {
  cn,
  downloadBlob,
  downloadCsvExport,
  formatDate,
  formatDateTime,
} from "@/lib/utils";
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
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const paymentStatusFilters: Array<{ value: PaymentStatus | "all"; label: string }> = [
  { value: "all", label: "All payments" },
  { value: "pending", label: "Payment pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Payment failed" },
  { value: "refunded", label: "Refunded" },
];

type ConfirmAction = "cancel" | "refund" | "approveRefund";

const confirmCopy: Record<
  ConfirmAction,
  { title: string; description: string; confirmLabel: string; toast: string }
> = {
  cancel: {
    title: "Cancel order",
    description:
      "The order is cancelled and its reserved items go back in stock. Cancelled orders cannot be changed afterwards.",
    confirmLabel: "Cancel order",
    toast: "Order cancelled",
  },
  refund: {
    title: "Refund order",
    description:
      "The order is marked refunded and its items go back in stock. No money is moved by the dashboard: pay the customer back through the payment method they used.",
    confirmLabel: "Refund",
    toast: "Order refunded",
  },
  approveRefund: {
    title: "Approve refund",
    description:
      "The order is marked refunded, its items go back in stock and the request is closed. No money is moved by the dashboard: pay the customer back through the payment method they used.",
    confirmLabel: "Approve refund",
    toast: "Order refunded",
  },
};

/** For orders paid by card in the app the API moves the money itself, through Stripe. */
const cardPaidDescription: Record<ConfirmAction, string> = {
  cancel:
    "The order is cancelled, its reserved items go back in stock and the full card payment is refunded to the customer through Stripe. If Stripe refuses the refund, the order is left unchanged.",
  refund:
    "The order is marked refunded, its items go back in stock and the full amount is refunded to the customer's card through Stripe. If Stripe refuses the refund, the order is left unchanged.",
  approveRefund:
    "The order is marked refunded, its items go back in stock, the request is closed and the full amount is refunded to the customer's card through Stripe. If Stripe refuses the refund, the order is left unchanged.",
};

export function OrdersPage() {
  const { t } = useI18n();
  const [request, setRequest] = useState<OrderListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    statuses: [],
    paymentStatus: "all",
    refundRequested: false,
    sort: { field: "createdAt", direction: "desc" },
  });
  const [selectedOrderPreview, setSelectedOrder] = useState<Order | undefined>();
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [refundDialog, setRefundDialog] = useState<"request" | "decline" | null>(null);
  const ordersQuery = useOrders(request);
  const orderDetailQuery = useOrderDetail(selectedOrderPreview?.id);
  const selectedOrder = orderDetailQuery.data ?? selectedOrderPreview;
  const mutations = useOrderMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const formatCurrency = useCurrencyFormatter();
  const permissions = useCurrentPermissions();
  const currentUser = useAuthStore((state) => state.user);

  const reviewsRefunds = canReviewRefundRequests(permissions);
  const refundRequestCountQuery = useRefundRequestCount(reviewsRefunds);
  const openRefundRequests = refundRequestCountQuery.data ?? 0;
  const paymentMethodsQuery = usePaymentMethodLookup(
    Boolean(selectedOrder?.paymentMethodId) && canAccess(permissions, "payments", "view"),
  );
  const requesterId = selectedOrder?.refundRequest?.requestedById;
  const requesterIsMe = Boolean(requesterId && requesterId === currentUser?.id);
  const requesterQuery = useStaffMember(
    requesterId,
    !requesterIsMe && canAccess(permissions, "users", "view"),
  );
  const requesterName = requesterIsMe
    ? `${currentUser?.name ?? ""} (${t("you")})`
    : requesterQuery.data?.name;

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
  const setRefundRequestedFilter = (refundRequested: boolean) =>
    setRequest((current) => ({ ...current, refundRequested, page: 1 }));

  const runConfirmAction = () => {
    if (!selectedOrder || !confirmAction) {
      return;
    }

    const action = confirmAction;
    const mutation =
      action === "cancel" ? mutations.cancelOrder : mutations.refundOrder;
    mutation.mutate(selectedOrder.id, {
      onSuccess: (order) => {
        setSelectedOrder(order);
        setConfirmAction(null);
        pushToast({ tone: "success", title: confirmCopy[action].toast });
      },
    });
  };

  const downloadInvoice = (order: Order) => {
    mutations.downloadInvoice.mutate(order.id, {
      onSuccess: ({ blob, filename }) => {
        downloadBlob(filename ?? `invoice-${order.invoice?.number ?? order.orderNumber}.pdf`, blob);
      },
    });
  };

  const actions = selectedOrder ? getOrderActions(permissions, selectedOrder) : null;
  const contact = selectedOrder ? getOrderContact(selectedOrder) : null;
  const guest = selectedOrder ? isGuestOrder(selectedOrder) : false;
  const refundPending =
    mutations.refundOrder.isPending ||
    mutations.declineRefundRequest.isPending ||
    mutations.requestRefund.isPending;

  return (
    <RouteGuard module="orders" action="view">
      <PageHeader
        title="Order Management"
        description="Review order details, fulfilment, payment status, notes, timelines, refunds, and exports."
        actions={
          <div className="flex flex-wrap gap-2">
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
            <Select
              className="xl:w-48"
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
        {selectedOrder && actions && contact ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
            <div className="space-y-5">
              <RefundRequestPanel
                order={selectedOrder}
                requesterName={requesterName}
                actions={actions}
                pending={refundPending}
                onApprove={() => setConfirmAction("approveRefund")}
                onDecline={() => setRefundDialog("decline")}
              />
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
                      title={t(timelineLabel(event))}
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
              <SectionPanel
                title={guest ? "Guest" : "Customer"}
                description={guest ? "Ordered without a customer account." : undefined}
                icon={UserRound}
                tone="sky"
              >
                <div className="grid gap-3 p-4">
                  <VisualRow
                    icon={UserRound}
                    tone="sky"
                    title={contact.name || t("Unknown")}
                    description={guest ? undefined : contact.email}
                    meta={guest ? <Badge>Guest</Badge> : undefined}
                  />
                  {guest && contact.email ? (
                    <VisualRow icon={Mail} tone="sky" title={contact.email} />
                  ) : null}
                  {contact.phone ? (
                    <VisualRow icon={Phone} tone="sky" title={contact.phone} />
                  ) : null}
                  <VisualRow
                    icon={MapPin}
                    tone="amber"
                    title={selectedOrder.shippingAddress.name}
                    description={[
                      selectedOrder.shippingAddress.line1,
                      selectedOrder.shippingAddress.city,
                      [selectedOrder.shippingAddress.region, selectedOrder.shippingAddress.postalCode]
                        .filter(Boolean)
                        .join(" "),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  />
                </div>
              </SectionPanel>
              <PaymentPanel
                order={selectedOrder}
                paymentMethod={
                  selectedOrder.paymentMethodId
                    ? paymentMethodsQuery.data?.get(selectedOrder.paymentMethodId)
                    : undefined
                }
                formatCurrency={formatCurrency}
                downloading={mutations.downloadInvoice.isPending}
                onDownloadInvoice={() => downloadInvoice(selectedOrder)}
              />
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
                    {selectedOrder.internalNotes || t("No notes.")}
                  </p>
                </div>
              </SectionPanel>
              {actions.canUpdateStatus ? (
                <SectionPanel
                  title="Status update"
                  icon={ClipboardCheck}
                  tone="indigo"
                >
                  <div className="p-4">
                    <OrderStatusForm
                      key={`${selectedOrder.id}-${selectedOrder.status}`}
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
              ) : null}
              {actions.canCancel || actions.canRefund || actions.canRequestRefund ? (
                <div className="flex flex-wrap gap-2">
                  {actions.canCancel ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmAction("cancel")}
                    >
                      Cancel
                    </Button>
                  ) : null}
                  {actions.canRefund ? (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setConfirmAction("refund")}
                    >
                      Refund
                    </Button>
                  ) : null}
                  {actions.canRequestRefund ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRefundDialog("request")}
                    >
                      Request refund
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </aside>
          </div>
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction ? confirmCopy[confirmAction].title : ""}
        description={
          confirmAction
            ? selectedOrder && isCardPaidOrder(selectedOrder)
              ? cardPaidDescription[confirmAction]
              : confirmCopy[confirmAction].description
            : ""
        }
        confirmLabel={confirmAction ? confirmCopy[confirmAction].confirmLabel : undefined}
        destructive
        pending={
          mutations.cancelOrder.isPending || mutations.refundOrder.isPending
        }
        onConfirm={runConfirmAction}
        onClose={() => setConfirmAction(null)}
      />
      <RequestRefundDialog
        open={refundDialog === "request" && Boolean(selectedOrder)}
        orderNumber={selectedOrder?.orderNumber ?? ""}
        pending={mutations.requestRefund.isPending}
        onClose={() => setRefundDialog(null)}
        onSubmit={async ({ reason }) => {
          if (!selectedOrder) return false;
          try {
            const order = await mutations.requestRefund.mutateAsync({
              orderId: selectedOrder.id,
              reason,
            });
            setSelectedOrder(order);
            setRefundDialog(null);
            pushToast({
              tone: "success",
              title: "Refund requested",
              description: "A manager will review it.",
            });
            return true;
          } catch {
            // The API's message is shown as a toast (see the MutationCache); the dialog stays open.
            return false;
          }
        }}
      />
      <DeclineRefundRequestDialog
        open={refundDialog === "decline" && Boolean(selectedOrder)}
        pending={mutations.declineRefundRequest.isPending}
        onClose={() => setRefundDialog(null)}
        onSubmit={async ({ note }) => {
          if (!selectedOrder) return false;
          try {
            const order = await mutations.declineRefundRequest.mutateAsync({
              orderId: selectedOrder.id,
              note: note || undefined,
            });
            setSelectedOrder(order);
            setRefundDialog(null);
            pushToast({ tone: "success", title: "Refund request declined" });
            return true;
          } catch {
            // The API's message is shown as a toast (see the MutationCache); the dialog stays open.
            return false;
          }
        }}
      />
    </RouteGuard>
  );
}
