"use client";

import { AlertTriangle, ClipboardCheck, Mail, MapPin, NotebookText, PackageCheck, Pencil, Phone, ReceiptText, UserRound } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { MetricChip, SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCurrentPermissions } from "@/features/auth/hooks/use-current-permissions";
import { PaymentPanel, RefundRequestPanel } from "@/features/orders/components/order-detail-panels";
import {
  ApproveOrderDialog,
  EditOrderDialog,
  MarkPaidDialog,
  PartialRefundDialog,
  ShipmentDialog,
  ShipmentUpdateDialog,
} from "@/features/orders/components/order-operation-dialogs";
import {
  AssigneePanel,
  OrderAmounts,
  ParcelsPanel,
  RefundsPanel,
} from "@/features/orders/components/order-operation-panels";
import { OrderStatusForm } from "@/features/orders/components/order-status-form";
import { DeclineRefundRequestDialog, RequestRefundDialog } from "@/features/orders/components/refund-request-dialogs";
import {
  useOrderDetail,
  useOrderMutations,
  usePaymentMethodLookup,
  useStaffMember,
} from "@/features/orders/hooks/use-orders";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { useFileDownload } from "@/hooks/use-file-download";
import { useI18n } from "@/i18n/i18n-provider";
import { countryName } from "@/lib/countries";
import {
  getOrderActions,
  getOrderContact,
  getOrderOperations,
  isCardPaidOrder,
  isClosedOrder,
  isDisputeOpen,
  isGuestOrder,
  timelineLabel,
} from "@/lib/order-actions";
import { canAccess } from "@/lib/permissions";
import { cn, formatDateTime } from "@/lib/utils";
import { ordersService } from "@/services/orders-service";
import { useAuthStore } from "@/stores/auth-store";
import { useToastStore } from "@/stores/toast-store";
import type { EntityId, Order, Shipment } from "@/types/domain";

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

type OperationDialog =
  | { kind: "markPaid" | "approve" | "edit" | "ship" | "refundPart" }
  | { kind: "shipment"; shipment: Shipment };

/** Everything about one order, with the actions this user may take on it. */
export function OrderDetailDialog({
  orderId,
  preview,
  onClose,
}: {
  orderId: EntityId;
  /** Shown until the detail has loaded, e.g. the row that was clicked. */
  preview?: Order;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [refundDialog, setRefundDialog] = useState<"request" | "decline" | null>(null);
  const [operation, setOperation] = useState<OperationDialog | null>(null);
  const orderDetailQuery = useOrderDetail(orderId);
  const order = orderDetailQuery.data ?? preview;
  const mutations = useOrderMutations();
  const download = useFileDownload();
  const pushToast = useToastStore((state) => state.pushToast);
  const formatCurrency = useCurrencyFormatter();
  const permissions = useCurrentPermissions();
  const currentUser = useAuthStore((state) => state.user);
  const canViewUsers = canAccess(permissions, "users", "view");

  const paymentMethodsQuery = usePaymentMethodLookup(
    Boolean(order?.paymentMethodId) && canAccess(permissions, "payments", "view"),
  );
  const requesterId = order?.refundRequest?.requestedById;
  const requesterIsMe = Boolean(requesterId && requesterId === currentUser?.id);
  const requesterQuery = useStaffMember(requesterId, !requesterIsMe && canViewUsers);
  const requesterName = requesterIsMe
    ? `${currentUser?.name ?? ""} (${t("you")})`
    : requesterQuery.data?.name;

  const runConfirmAction = () => {
    if (!order || !confirmAction) {
      return;
    }

    const action = confirmAction;
    const mutation = action === "cancel" ? mutations.cancelOrder : mutations.refundOrder;
    mutation.mutate(order.id, {
      onSuccess: () => {
        setConfirmAction(null);
        pushToast({ tone: "success", title: confirmCopy[action].toast });
      },
    });
  };

  /** After an operation succeeded; on errors the dialog stays open and the API's message is a toast. */
  const finished = (title: string) => ({
    onSuccess: () => {
      setOperation(null);
      pushToast({ tone: "success", title });
    },
  });

  const actions = order ? getOrderActions(permissions, order) : null;
  const operations = order ? getOrderOperations(permissions, order) : null;
  const contact = order ? getOrderContact(order) : null;
  const guest = order ? isGuestOrder(order) : false;
  const refundPending =
    mutations.refundOrder.isPending ||
    mutations.declineRefundRequest.isPending ||
    mutations.requestRefund.isPending;

  return (
    <>
      <Dialog
        open
        title={order?.orderNumber ?? "Order"}
        description="Order detail, invoice summary, fulfilment state, timeline, and internal notes."
        onClose={onClose}
        className="max-w-5xl"
      >
        {orderDetailQuery.isError ? <ErrorState error={orderDetailQuery.error} /> : null}
        {!order && orderDetailQuery.isLoading ? <Skeleton className="h-64 w-full" /> : null}
        {order && actions && operations && contact ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
            <div className="space-y-5">
              {order.disputeStatus ? (
                <div
                  className={cn(
                    "flex gap-3 rounded-xl border p-4 text-sm",
                    isDisputeOpen(order) ? "border-danger/25 bg-danger-soft" : "border-border bg-muted/40",
                  )}
                  role={isDisputeOpen(order) ? "alert" : undefined}
                >
                  <AlertTriangle
                    className={cn("h-5 w-5 shrink-0", isDisputeOpen(order) ? "text-danger" : "text-muted-foreground")}
                  />
                  <div>
                    <p className="font-semibold">
                      {t("The customer disputed the card payment")}: {t(order.disputeStatus).replace(/_/g, " ")}
                    </p>
                    {isDisputeOpen(order) ? (
                      <p className="mt-1 text-muted-foreground">
                        {t("Answer the dispute in Stripe, and do not send or refund anything before it is settled.")}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}
              {order.awaitingApproval ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm">
                  <div>
                    <p className="font-semibold">{t("This order is waiting for approval")}</p>
                    <p className="mt-1 text-muted-foreground">
                      {t("It is above the approval threshold and cannot be processed or shipped yet.")}
                    </p>
                  </div>
                  {operations.canApproveOrder ? (
                    <Button type="button" onClick={() => setOperation({ kind: "approve" })}>
                      Approve order
                    </Button>
                  ) : null}
                </div>
              ) : null}
              <RefundRequestPanel
                order={order}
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
                  operations.canEdit ? (
                    <Button type="button" variant="outline" size="sm" onClick={() => setOperation({ kind: "edit" })}>
                      <Pencil className="h-4 w-4" />
                      Edit order
                    </Button>
                  ) : (
                  <div className="hidden gap-2 sm:grid sm:grid-cols-2">
                    <MetricChip
                      label="Items"
                      value={String(order.items.length)}
                      tone="teal"
                    />
                    <MetricChip
                      label="Total"
                      value={formatCurrency(order.total)}
                      tone="indigo"
                    />
                  </div>
                  )
                }
              >
                <div className="grid gap-3 p-4">
                  {order.items.map((item) => (
                    <VisualRow
                      key={item.id}
                      icon={PackageCheck}
                      tone="teal"
                      title={item.productName}
                      description={[
                        `${item.sku} x ${item.quantity}`,
                        item.shippedQuantity ? `${t("Sent")}: ${item.shippedQuantity}` : null,
                        item.refundedQuantity ? `${t("Refunded")}: ${item.refundedQuantity}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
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
                    value={formatCurrency(order.subtotal)}
                    tone="teal"
                  />
                  <MetricChip
                    label="Tax"
                    value={formatCurrency(order.taxTotal)}
                    tone="amber"
                  />
                  <MetricChip
                    label="Shipping"
                    value={formatCurrency(order.shippingTotal)}
                    tone="sky"
                  />
                  <MetricChip
                    label="Discount"
                    value={`-${formatCurrency(order.discountTotal)}`}
                    tone="rose"
                  />
                </div>
                <OrderAmounts order={order} formatCurrency={formatCurrency} />
              </SectionPanel>
              <ParcelsPanel
                order={order}
                operations={operations}
                downloading={download.isPending}
                onShip={() => setOperation({ kind: "ship" })}
                onEdit={(shipment) => setOperation({ kind: "shipment", shipment })}
                onPackingSlip={(shipment) =>
                  download.mutate({
                    load: () => ordersService.downloadPackingSlip(order.id, shipment?.id),
                    fallbackName: `packing-slip-${order.orderNumber}.pdf`,
                  })
                }
              />
              <RefundsPanel
                order={order}
                formatCurrency={formatCurrency}
                downloading={download.isPending}
                onCreditNote={(refund) =>
                  download.mutate({
                    load: () => ordersService.downloadCreditNote(order.id, refund.id),
                    fallbackName: `${refund.creditNoteNumber ?? `credit-note-${order.orderNumber}`}.pdf`,
                  })
                }
              />
              <SectionPanel
                title="Timeline"
                description="Customer-visible and internal order state changes."
                icon={ClipboardCheck}
                tone="indigo"
              >
                <div className="grid gap-3 p-4">
                  {order.timeline.map((event) => (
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
                    title={order.shippingAddress.name}
                    description={[
                      order.shippingAddress.line1,
                      order.shippingAddress.line2,
                      order.shippingAddress.city,
                      [order.shippingAddress.region, order.shippingAddress.postalCode]
                        .filter(Boolean)
                        .join(" "),
                      countryName(order.shippingAddress.country, locale),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  />
                </div>
              </SectionPanel>
              <PaymentPanel
                order={order}
                paymentMethod={
                  order.paymentMethodId
                    ? paymentMethodsQuery.data?.get(order.paymentMethodId)
                    : undefined
                }
                formatCurrency={formatCurrency}
                downloading={download.isPending}
                onDownloadInvoice={() =>
                  download.mutate({
                    load: () => ordersService.downloadInvoice(order.id),
                    fallbackName: `invoice-${order.invoice?.number ?? order.orderNumber}.pdf`,
                  })
                }
              />
              {operations.canMarkPaid ? (
                <Button type="button" className="w-full" onClick={() => setOperation({ kind: "markPaid" })}>
                  Mark as paid
                </Button>
              ) : null}
              <AssigneePanel
                order={order}
                canAssign={operations.canAssign}
                pending={mutations.assignOrder.isPending}
                onAssign={(userId) =>
                  mutations.assignOrder.mutate(
                    { orderId: order.id, userId },
                    { onSuccess: () => pushToast({ tone: "success", title: "Assignment saved" }) },
                  )
                }
              />
              <SectionPanel title="State" icon={PackageCheck} tone="teal">
                <div className="flex flex-wrap gap-2 p-4">
                  <StatusBadge value={order.status} />
                  <StatusBadge value={order.paymentStatus} />
                  <StatusBadge value={order.fulfillmentStatus} />
                  {order.source === "staff" ? <Badge tone="info">Phone order</Badge> : null}
                </div>
              </SectionPanel>
              <SectionPanel
                title="Internal notes"
                icon={NotebookText}
                tone="rose"
              >
                <div className="p-4">
                  <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
                    {order.internalNotes || t("No notes.")}
                  </p>
                </div>
              </SectionPanel>
              {actions.canUpdateStatus && !isClosedOrder(order) ? (
                <SectionPanel
                  title="Status update"
                  icon={ClipboardCheck}
                  tone="indigo"
                >
                  <div className="p-4">
                    <OrderStatusForm
                      key={`${order.id}-${order.status}`}
                      order={order}
                      pending={mutations.updateStatus.isPending}
                      onSubmit={async (values) => {
                        await mutations.updateStatus.mutateAsync({
                          orderId: order.id,
                          status: values.status,
                          internalNotes: values.internalNotes || undefined,
                          paymentReceived: values.paymentReceived || undefined,
                        });
                        pushToast({ tone: "success", title: "Order updated" });
                      }}
                    />
                  </div>
                </SectionPanel>
              ) : null}
              {actions.canCancel || actions.canRefund || operations.canRefundPart || actions.canRequestRefund ? (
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
                  {operations.canRefundPart ? (
                    <Button type="button" variant="outline" onClick={() => setOperation({ kind: "refundPart" })}>
                      Refund a part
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
            ? order && isCardPaidOrder(order)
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
        open={refundDialog === "request" && Boolean(order)}
        orderNumber={order?.orderNumber ?? ""}
        pending={mutations.requestRefund.isPending}
        onClose={() => setRefundDialog(null)}
        onSubmit={async ({ reason }) => {
          if (!order) return false;
          try {
            await mutations.requestRefund.mutateAsync({
              orderId: order.id,
              reason,
            });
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
        open={refundDialog === "decline" && Boolean(order)}
        pending={mutations.declineRefundRequest.isPending}
        onClose={() => setRefundDialog(null)}
        onSubmit={async ({ note }) => {
          if (!order) return false;
          try {
            await mutations.declineRefundRequest.mutateAsync({
              orderId: order.id,
              note: note || undefined,
            });
            setRefundDialog(null);
            pushToast({ tone: "success", title: "Refund request declined" });
            return true;
          } catch {
            // The API's message is shown as a toast (see the MutationCache); the dialog stays open.
            return false;
          }
        }}
      />
      {order && operation?.kind === "markPaid" ? (
        <MarkPaidDialog
          order={order}
          pending={mutations.markPaid.isPending}
          formatCurrency={formatCurrency}
          onClose={() => setOperation(null)}
          onSubmit={(input) => mutations.markPaid.mutate({ orderId: order.id, ...input }, finished("Payment recorded"))}
        />
      ) : null}
      {order && operation?.kind === "approve" ? (
        <ApproveOrderDialog
          order={order}
          pending={mutations.approveOrder.isPending}
          onClose={() => setOperation(null)}
          onSubmit={(input) => mutations.approveOrder.mutate({ orderId: order.id, ...input }, finished("Order approved"))}
        />
      ) : null}
      {order && operation?.kind === "edit" ? (
        <EditOrderDialog
          order={order}
          pending={mutations.editOrder.isPending}
          formatCurrency={formatCurrency}
          onClose={() => setOperation(null)}
          onSubmit={(input) => mutations.editOrder.mutate({ orderId: order.id, input }, finished("Order updated"))}
        />
      ) : null}
      {order && operation?.kind === "ship" ? (
        <ShipmentDialog
          order={order}
          pending={mutations.createShipment.isPending}
          onClose={() => setOperation(null)}
          onSubmit={(input) => mutations.createShipment.mutate({ orderId: order.id, input }, finished("Parcel sent"))}
        />
      ) : null}
      {order && operation?.kind === "shipment" ? (
        <ShipmentUpdateDialog
          shipment={operation.shipment}
          pending={mutations.updateShipment.isPending}
          onClose={() => setOperation(null)}
          onSubmit={(input) =>
            mutations.updateShipment.mutate(
              { orderId: order.id, shipmentId: operation.shipment.id, input },
              finished("Parcel updated"),
            )
          }
        />
      ) : null}
      {order && operation?.kind === "refundPart" ? (
        <PartialRefundDialog
          order={order}
          pending={mutations.refundPart.isPending}
          formatCurrency={formatCurrency}
          onClose={() => setOperation(null)}
          onSubmit={(input) => mutations.refundPart.mutate({ orderId: order.id, input }, finished("Refund recorded"))}
        />
      ) : null}
    </>
  );
}
