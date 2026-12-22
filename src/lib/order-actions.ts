import { canAccess } from "@/lib/permissions";
import type { Order, OrderItem, PaymentStatus } from "@/types/domain";
import type { PermissionMap } from "@/types/permissions";

/** Which order actions the current user gets, from their effective permissions and the order's state. */
export type OrderActions = {
  /** PATCH /orders/:id/status (orders:update). */
  canUpdateStatus: boolean;
  /** POST /orders/:id/cancel. */
  canCancel: boolean;
  /** POST /orders/:id/refund without an open request (orders:approve). */
  canRefund: boolean;
  /** POST /orders/:id/refund answering an open request (orders:approve). */
  canApproveRefundRequest: boolean;
  /** POST /orders/:id/refund-request/decline (orders:approve). */
  canDeclineRefundRequest: boolean;
  /** POST /orders/:id/refund-request: staff who may update orders but not refund them. */
  canRequestRefund: boolean;
};

type OrderState = Pick<Order, "status" | "refundRequest"> &
  Partial<Pick<Order, "paymentStatus" | "paymentProvider" | "total" | "giftCardTotal">>;

const CLOSED_STATUSES: ReadonlySet<string> = new Set(["cancelled", "refunded"]);

/** Money was received and at least part of it is still kept, so the order can be refunded (further). */
export function isPaidOrder(order: { paymentStatus: PaymentStatus }) {
  return order.paymentStatus === "paid" || order.paymentStatus === "partially_refunded";
}

/** Cancelled and refunded orders are final: the API rejects every further change. */
export function isClosedOrder(order: Pick<Order, "status">) {
  return CLOSED_STATUSES.has(order.status);
}

export function getOrderActions(
  permissions: PermissionMap | undefined,
  order: OrderState,
): OrderActions {
  const canUpdate = canAccess(permissions, "orders", "update");
  const canApprove = canAccess(permissions, "orders", "approve");
  const closed = isClosedOrder(order);
  const requested = Boolean(order.refundRequest);
  // Cash and transfers already received must be refunded, not cancelled (the API answers 409).
  const paidOffline =
    order.paymentStatus !== undefined &&
    isPaidOrder({ paymentStatus: order.paymentStatus }) &&
    !order.paymentProvider &&
    (order.total ?? 0) > (order.giftCardTotal ?? 0);

  return {
    canUpdateStatus: canUpdate,
    // Delivered orders can no longer be cancelled (the API answers 409).
    canCancel: canApprove && !closed && order.status !== "delivered" && !paidOffline,
    canRefund: canApprove && !closed && !requested,
    canApproveRefundRequest: canApprove && !closed && requested,
    canDeclineRefundRequest: canApprove && requested,
    canRequestRefund: canUpdate && !canApprove && !closed && !requested,
  };
}

/** Managers who can answer refund requests see the open-request count. */
export function canReviewRefundRequests(permissions: PermissionMap | undefined) {
  return canAccess(permissions, "orders", "approve");
}

/** Orders placed without a customer account. */
export function isGuestOrder(order: Pick<Order, "customerId" | "customer" | "guest">) {
  return order.guest ?? (!order.customerId && !order.customer?.id);
}

/** Paid by card in the app: refunding or cancelling it sends the money back to the card through Stripe. */
export function isCardPaidOrder(order: Pick<Order, "paymentProvider" | "paymentStatus">) {
  return order.paymentProvider === "stripe" && isPaidOrder(order);
}

/** A card order still waiting for its payment; the API cancels it automatically at `paymentDueAt`. */
export function isAwaitingCardPayment(order: Pick<Order, "paymentProvider" | "paymentStatus" | "status">) {
  return (
    order.paymentProvider === "stripe" &&
    (order.paymentStatus === "pending" || order.paymentStatus === "failed") &&
    !isClosedOrder(order)
  );
}

/** Timeline labels for the API's payment events (it title-cases the raw status otherwise). */
const TIMELINE_LABELS: Record<string, string> = {
  paid: "Payment received",
  payment_failed: "Payment failed",
  partially_refunded: "Partially refunded",
  partially_shipped: "Partly shipped",
  approved: "Order approved",
  edited: "Order changed",
  dispute: "Payment dispute",
  return_requested: "Return requested",
  return_approved: "Return approved",
  return_rejected: "Return rejected",
  return_received: "Return received",
  return_refunded: "Return refunded",
  return_cancelled: "Return cancelled",
};

export function timelineLabel(event: { status?: string; label: string }) {
  return (event.status && TIMELINE_LABELS[event.status.toLowerCase()]) || event.label;
}

/** Who to contact about the order: the linked customer, or the guest's checkout details. */
export function getOrderContact(order: Pick<Order, "customer" | "shippingAddress">) {
  const address = order.shippingAddress;
  return {
    name: order.customer?.name || address?.name || "",
    email: order.customer?.email || address?.email || "",
    phone: order.customer?.phone || address?.phone || "",
  };
}

/** The staff operations on an order besides status changes, cancelling and full refunds. */
export type OrderOperations = {
  /** POST /orders/:id/mark-paid: cash or a bank transfer was received. */
  canMarkPaid: boolean;
  /** POST /orders/:id/approve: release an order held by the approval threshold. */
  canApproveOrder: boolean;
  /** PATCH /orders/:id/assignee. */
  canAssign: boolean;
  /** PATCH /orders/:id: only before payment and shipping. */
  canEdit: boolean;
  /** POST /orders/:id/shipments: something is left to send. */
  canShip: boolean;
  /** PATCH /orders/:id/shipments/:shipmentId. */
  canUpdateShipments: boolean;
  /** POST /orders/:id/refunds: part of a paid order. */
  canRefundPart: boolean;
};

/** Units of a line that can still be sent. */
export function unshippedQuantity(item: OrderItem) {
  return Math.max(0, item.quantity - (item.shippedQuantity ?? 0) - (item.refundedQuantity ?? 0));
}

export function getOrderOperations(permissions: PermissionMap | undefined, order: Order): OrderOperations {
  const canUpdate = canAccess(permissions, "orders", "update");
  const canApprove = canAccess(permissions, "orders", "approve");
  const closed = isClosedOrder(order);

  return {
    canMarkPaid:
      canUpdate &&
      !closed &&
      !order.paymentProvider &&
      (order.paymentStatus === "pending" || order.paymentStatus === "failed"),
    canApproveOrder: canApprove && !closed && Boolean(order.awaitingApproval),
    canAssign: canUpdate,
    canEdit:
      canUpdate &&
      (order.status === "pending" || order.status === "processing") &&
      order.paymentStatus === "pending" &&
      !order.paymentProvider &&
      !order.giftCardTotal &&
      !order.loyaltyPointsUsed &&
      order.items.every((item) => !item.shippedQuantity),
    canShip:
      canUpdate &&
      !order.awaitingApproval &&
      (order.status === "pending" || order.status === "processing" || order.status === "shipped") &&
      (order.paymentProvider !== "stripe" || isPaidOrder(order)) &&
      order.items.some((item) => unshippedQuantity(item) > 0),
    canUpdateShipments: canUpdate,
    canRefundPart:
      canApprove && !closed && !order.refundRequest && isPaidOrder(order) && refundableTotal(order) > 0,
  };
}

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** What was paid and not refunded yet. */
export function refundableTotal(order: Pick<Order, "total" | "refundedTotal">) {
  return roundMoney(order.total - (order.refundedTotal ?? 0));
}

/**
 * What the buyer paid for `quantity` units of a line, calculated like the API:
 * price minus its share of the discount, plus tax.
 */
export function lineRefundAmount(
  item: OrderItem,
  quantity: number,
  order: Pick<Order, "items" | "discountTotal" | "subtotal">,
) {
  const linePrice = (row: OrderItem) => row.totalPrice ?? row.unitPrice * row.quantity;
  const price = linePrice(item);
  const storedDiscounts = order.items.reduce((sum, row) => sum + (row.discountTotal ?? 0), 0);
  const discount =
    order.discountTotal > 0 && storedDiscounts === 0
      ? (order.discountTotal * price) / (order.subtotal || 1)
      : (item.discountTotal ?? 0);
  return roundMoney(((price - discount) * (1 + item.taxRate / 100) * quantity) / item.quantity);
}

/** The card issuer still has to decide, or already decided against the store. */
export function isDisputeOpen(order: Pick<Order, "disputeStatus">) {
  return Boolean(order.disputeStatus) && !["won", "warning_closed", "prevented"].includes(order.disputeStatus ?? "");
}
